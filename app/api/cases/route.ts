import { listCases } from "@/lib/repository";

export async function GET() {
  try {
    const cases = await listCases();
    const summaries = cases.map((record) => {
      const summary = { ...record };
      delete summary.imageDataUrl;
      return summary;
    });
    return Response.json({ cases: summaries });
  } catch (error) {
    console.error("Could not read case repository", error);
    return Response.json({ error: "Cases are unavailable right now." }, { status: 500 });
  }
}
