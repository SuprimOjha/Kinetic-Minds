import { createHash, randomUUID } from "node:crypto";

type UploadedPhoto = {
  publicId: string;
  format: "jpg" | "png" | "webp";
};

function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary photo storage is not configured. Set the cloud name, API key and API secret.");
  }
  return { cloudName, apiKey, apiSecret };
}

export async function uploadReportPhoto(dataUrl: string, caseId: string): Promise<UploadedPhoto> {
  const match = dataUrl.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error("The report photo must be a JPEG, PNG or WebP image.");

  const mimeType = `image/${match[1]}`;
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.byteLength === 0 || bytes.byteLength > 7_500_000) {
    throw new Error("The compressed photo is too large.");
  }

  const config = cloudinaryConfig();
  const safeCaseId = caseId.replace(/[^A-Za-z0-9_-]/g, "");
  if (!safeCaseId) throw new Error("The report identifier is invalid.");

  const publicId = `reports/${safeCaseId}/${randomUUID()}`;
  const form = new FormData();
  form.set("file", new Blob([bytes], { type: mimeType }), `report.${match[1] === "jpeg" ? "jpg" : match[1]}`);
  form.set("public_id", publicId);
  form.set("type", "authenticated");
  form.set("overwrite", "false");

  const credentials = Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString("base64");
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`,
    {
      method: "POST",
      headers: { Authorization: `Basic ${credentials}` },
      body: form,
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    console.error("Cloudinary report photo upload rejected", {
      status: response.status,
      detail: detail.slice(0, 500),
    });
    throw new Error(`Cloudinary photo upload failed (${response.status}). Check the server Cloudinary configuration.`);
  }

  const uploaded = await response.json() as { public_id?: string; format?: string };
  if (uploaded.public_id !== publicId || !uploaded.format || !["jpg", "png", "webp"].includes(uploaded.format)) {
    throw new Error("Cloudinary returned incomplete photo metadata.");
  }

  return { publicId: uploaded.public_id, format: uploaded.format as UploadedPhoto["format"] };
}

export function createSignedPhotoUrl(publicId: string, format: string): string {
  const config = cloudinaryConfig();
  if (!/^reports\/KT-[A-Z0-9]{8}\/[0-9a-f-]{36}$/.test(publicId) || !["jpg", "png", "webp"].includes(format)) {
    throw new Error("The stored Cloudinary photo reference is invalid.");
  }

  const deliveryPath = `${publicId}.${format}`;
  const signature = createHash("sha1")
    .update(`${deliveryPath}${config.apiSecret}`)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "")
    .slice(0, 8);

  const encodedPublicId = publicId.split("/").map(encodeURIComponent).join("/");
  return `https://res.cloudinary.com/${encodeURIComponent(config.cloudName)}/image/authenticated/s--${signature}--/${encodedPublicId}.${format}`;
}
