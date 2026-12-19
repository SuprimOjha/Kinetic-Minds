import { getCase } from "@/lib/repository";

export async function GET(_request: Request, context: RouteContext<"/api/cases/[id]">) {
  const { id } = await context.params;
  try {
    const record = await getCase(id);
    return record
      ? Response.json({ case: record })
      : Response.json({ error: "Case not found." }, { status: 404 });
  } catch (error) {
    console.error("Could not read case", error);
    return Response.json({ error: "Case is unavailable right now." }, { status: 500 });
  }
}
