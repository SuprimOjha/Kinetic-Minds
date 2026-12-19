import { getCase } from "@/lib/repository";
import { canAccessCase, getStaffSession, publicCaseRecord } from "@/lib/staff-auth";

export async function GET(request: Request, context: RouteContext<"/api/cases/[id]">) {
  const { id } = await context.params;
  try {
    const record = await getCase(id);
    if (!record) return Response.json({ error: "Case not found." }, { status: 404 });

    const staff = await getStaffSession(request);
    const canReview = Boolean(staff && canAccessCase(staff, record));
    return Response.json({
      case: canReview ? record : publicCaseRecord(record),
      canReview,
    });
  } catch (error) {
    console.error("Could not read case", error);
    return Response.json({ error: "Case is unavailable right now." }, { status: 500 });
  }
}
