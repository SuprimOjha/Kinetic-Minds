import { zaiProviderStatus } from "@/lib/zai";

// Reports which Z.ai provider the server will use. It never exposes key
// material: only the provider class is named, so operators can confirm the
// end-to-end integration from the client without leaking credentials.
export async function GET() {
  const status = zaiProviderStatus();
  return Response.json(
    {
      zai: {
        configured: status.configured,
        provider: status.provider,
        textModel: process.env.ZAI_TEXT_MODEL?.trim() || null,
        visionModel: process.env.ZAI_VISION_MODEL?.trim() || null,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
