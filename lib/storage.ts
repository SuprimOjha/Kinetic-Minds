import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { stripImageMetadata, type ImageFormat } from "./image-metadata";

type UploadedPhoto = {
  publicId: string;
  format: "jpg" | "png" | "webp";
};

// Decode the submitted data URL, then strip embedded metadata server-side.
// The browser normally removes metadata by re-encoding the photo before
// upload; this is the deterministic safeguard for clients that skip that
// step. A photo whose container cannot be parsed confidently is stored
// unchanged and reported in the server log rather than blocking the report.
function decodeReportPhoto(dataUrl: string): { bytes: Buffer<ArrayBuffer>; format: ImageFormat } {
  const match = dataUrl.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error("The report photo must be a JPEG, PNG or WebP image.");

  const decoded = Buffer.from(match[2], "base64");
  if (decoded.byteLength === 0 || decoded.byteLength > 7_500_000) {
    throw new Error("The compressed photo is too large.");
  }

  const format: ImageFormat = match[1] === "jpeg" ? "jpg" : (match[1] as ImageFormat);
  const stripped = stripImageMetadata(decoded, format);
  if (!stripped.parseable) {
    console.warn("Report photo metadata inspection skipped; image structure not recognized", { format });
  } else if (stripped.removed.length > 0) {
    console.info("Report photo metadata stripped before storage", { format, removed: stripped.removed });
  }
  return { bytes: bufferFromBytes(stripped.bytes), format };
}

// Copy the bytes into a concrete ArrayBuffer-backed Buffer so the result is
// accepted both by fs.writeFile and by the Blob multipart upload body.
// Return type is inferred: Buffer.concat yields Buffer<ArrayBuffer>.
function bufferFromBytes(bytes: Uint8Array) {
  return Buffer.concat([bytes]);
}

function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary photo storage is not configured. Set the cloud name, API key and API secret.");
  }
  return { cloudName, apiKey, apiSecret };
}

// --- Local private photo store -------------------------------------------
// When Cloudinary is not configured, photos are kept in a private server-side
// directory that is never statically served. Delivery still goes exclusively
// through the authenticated /api/cases/[id]/photo route, so the privacy model
// (officer-only access, no public asset URL) is preserved.

const localPhotoRoot = path.join(process.cwd(), "data", "photos");
const localPublicIdPattern = /^local\/KT-[A-Z0-9]{8}\/[0-9a-f-]{36}$/;

export function isLocalPhotoRef(publicId: string | undefined): boolean {
  return Boolean(publicId && localPublicIdPattern.test(publicId));
}

function safeLocalPhotoPath(publicId: string): string {
  if (!localPublicIdPattern.test(publicId)) throw new Error("The stored local photo reference is invalid.");
  const resolved = path.resolve(localPhotoRoot, publicId.slice("local/".length));
  if (!resolved.startsWith(path.resolve(localPhotoRoot) + path.sep)) {
    throw new Error("The stored local photo reference is invalid.");
  }
  return resolved;
}

async function uploadLocalReportPhoto(dataUrl: string, caseId: string): Promise<UploadedPhoto> {
  const { bytes, format } = decodeReportPhoto(dataUrl);

  const safeCaseId = caseId.replace(/[^A-Za-z0-9_-]/g, "");
  if (!safeCaseId) throw new Error("The report identifier is invalid.");

  const photoId = randomUUID();
  const dir = path.join(localPhotoRoot, safeCaseId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${photoId}.${format}`), bytes);
  return { publicId: `local/${safeCaseId}/${photoId}`, format };
}

export async function readLocalPhoto(
  publicId: string,
  format: "jpg" | "png" | "webp",
): Promise<{ bytes: Buffer; contentType: string }> {
  if (!["jpg", "png", "webp"].includes(format)) throw new Error("The stored local photo format is invalid.");
  const basePath = safeLocalPhotoPath(publicId);
  const bytes = await readFile(`${basePath}.${format}`);
  const contentType = format === "jpg" ? "image/jpeg" : format === "png" ? "image/png" : "image/webp";
  return { bytes, contentType };
}

export async function uploadReportPhoto(dataUrl: string, caseId: string): Promise<UploadedPhoto> {
  const cloudinaryReady = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim()
    && process.env.CLOUDINARY_API_KEY?.trim()
    && process.env.CLOUDINARY_API_SECRET?.trim(),
  );
  if (!cloudinaryReady) {
    // The local private store needs a writable server filesystem; managed
    // serverless deployments (Netlify) must configure Cloudinary instead.
    if (process.env.NETLIFY === "true") {
      throw new Error("Cloudinary photo storage is not configured. Set the cloud name, API key and API secret.");
    }
    return uploadLocalReportPhoto(dataUrl, caseId);
  }

  const { bytes, format } = decodeReportPhoto(dataUrl);

  const config = cloudinaryConfig();
  const safeCaseId = caseId.replace(/[^A-Za-z0-9_-]/g, "");
  if (!safeCaseId) throw new Error("The report identifier is invalid.");

  const publicId = `reports/${safeCaseId}/${randomUUID()}`;
  const mimeType = format === "jpg" ? "image/jpeg" : `image/${format}`;
  const form = new FormData();
  form.set("file", new Blob([bytes], { type: mimeType }), `report.${format}`);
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
