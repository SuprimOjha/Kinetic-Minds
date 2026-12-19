import { listCases } from "@/lib/repository";

export async function GET() {
  try {
    const cases = await listCases();
    return Response.json({
      cases: cases.map(({ imageDataUrl: _privateImage, ...summary }) => summary),
    });
  } catch (error) {
    console.error("Could not read case repository", error);
    return Response.json({ error: "Cases are unavailable right now." }, { status: 500 });
  }
}
