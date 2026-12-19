import { randomUUID } from "node:crypto";

function storageConfig() {
  // Keep storage aligned with the database repository: some Netlify deployments
  // expose the project URL under the public URL variable while the secret key
  // remains server-only.
  const url = process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new Error("Server-side Supabase storage is not configured. Set the project URL and server secret key.");
  }
  return { url: url.replace(/\/+$/, ""), key, isLegacyJwt: key.startsWith("eyJ") };
}

function storageHeaders(key: string, isLegacyJwt: boolean, contentType?: string) {
  return {
    apikey: key,
    // Legacy service_role keys are JWTs. New sb_secret_ keys must not be
    // sent as Bearer tokens; the API gateway authenticates them via apikey.
    ...(isLegacyJwt ? { Authorization: \`Bearer \${key}\` } : {}),
    ...(contentType ? { "Content-Type": contentType } : {}),
  };
}

export async function uploadReportPhoto(dataUrl: string, caseId: string): Promise<string> {
  const match = dataUrl.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error("The report photo must be a JPEG, PNG or WebP image.");
  const extension = match[1] === "jpeg" ? "jpg" : match[1];
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.byteLength === 0 || bytes.byteLength > 7_500_000) throw new Error("The compressed photo is too large.");

  const config = storageConfig();
  const path = \`\${caseId}/\${randomUUID()}.\${extension}\`;
  const response = await fetch(\`\${config.url}/storage/v1/object/report-photos/\${path.split("/").map(encodeURIComponent).join("/")}\`, {
    method: "POST",
    headers: { ...storageHeaders(config.key, config.isLegacyJwt, \`image/\${match[1]}\`), "x-upsert": "false" },
    body: bytes,
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    const detail = await response.text();
    // Keep provider diagnostics in server logs, not in the public response.
    console.error("Supabase private photo upload rejected", {
      status: response.status,
      detail: detail.slice(0, 500),
      bucket: "report-photos",
    });
    throw new Error(\`Private photo upload failed (\${response.status}). Check the server storage configuration and report-photos bucket.\`);
  }
  return path;
}

export async function createSignedPhotoUrl(path: string, expiresIn = 300): Promise<string> {
  const config = storageConfig();
  const safePath = path.split("/").map(encodeURIComponent).join("/");
  const response = await fetch(\`\${config.url}/storage/v1/object/sign/report-photos/\${safePath}\`, {
    method: "POST",
    headers: { ...storageHeaders(config.key, config.isLegacyJwt, "application/json") },
    body: JSON.stringify({ expiresIn }),
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error(\`Private photo signing failed (\${response.status}).\`);
  const data = await response.json() as { signedURL?: string };
  if (!data.signedURL) throw new Error("Supabase did not return a signed photo URL.");
  return data.signedURL.startsWith("http")
    ? data.signedURL
    : \`\${config.url}/storage/v1\${data.signedURL.startsWith("/") ? data.signedURL : \`/\${data.signedURL}\`}\`;
}
