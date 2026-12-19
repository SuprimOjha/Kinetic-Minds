import { getCase } from "@/lib/repository";
import { canAccessCase, getStaffSession } from "@/lib/staff-auth";
import { createSignedPhotoUrl, isLocalPhotoRef, readLocalPhoto } from "@/lib/storage";

type CaseRouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: CaseRouteContext) {
  const { id } = await context.params;
  try {
    const record = await getCase(id);
    if (!record) return new Response("Not found.", { status: 404 });

    const staff = await getStaffSession(request);
    if (!staff || !canAccessCase(staff, record)) {
      return new Response("Not found.", { status: 404, headers: { "Cache-Control": "no-store" } });
    }
    if (!record.imageCloudinaryPublicId || !record.imageCloudinaryFormat) {
      return new Response("Photo not found.", { status: 404, headers: { "Cache-Control": "no-store" } });
    }

    // Locally stored photos are private server files delivered after the
    // officer access check; Cloudinary photos are fetched via a signed URL.
    if (isLocalPhotoRef(record.imageCloudinaryPublicId)) {
      const { bytes, contentType } = await readLocalPhoto(record.imageCloudinaryPublicId, record.imageCloudinaryFormat);
      return new Response(new Uint8Array(bytes), {
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "private, no-store, max-age=0",
          "X-Content-Type-Options": "nosniff",
          "Content-Disposition": "inline",
        },
      });
    }

    const signedUrl = createSignedPhotoUrl(record.imageCloudinaryPublicId, record.imageCloudinaryFormat);
    const upstream = await fetch(signedUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    if (!upstream.ok || !upstream.body) {
      console.error("Cloudinary photo delivery failed", { status: upstream.status, caseId: id });
      return new Response("Photo unavailable.", { status: 502, headers: { "Cache-Control": "no-store" } });
    }

    const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";
    if (!["image/jpeg", "image/png", "image/webp"].includes(contentType)) {
      return new Response("Unsupported photo format.", { status: 502, headers: { "Cache-Control": "no-store" } });
    }

    return new Response(upstream.body, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": "inline",
      },
    });
  } catch (error) {
    console.error("Could not deliver Cloudinary case photo", error);
    return new Response("Photo unavailable.", { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
