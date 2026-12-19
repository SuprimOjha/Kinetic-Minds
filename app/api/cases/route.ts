import { listCases } from "@/lib/repository";

export async function GET() {
  try {
    return Response.json({ cases: await listCases() });
  } catch (error) {
    console.error("Could not read case repository", error);
    return Response.json({ error: "Cases are unavailable right now." }, { status: 500 });
  }
}
