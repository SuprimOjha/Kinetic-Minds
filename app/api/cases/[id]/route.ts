import { getCase } from "@/lib/repository";
import { canAccessCase, getStaffSession, publicCaseRecord } from "@/lib/staff-auth";

type CaseRouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: CaseRouteContext) {
  const { id } = await context.params;
  try {
    const record = await getCase(id);
    if (!record) return Response.json({ error: "Case not found." }, { status: 404 });

    const staff = await getStaffSession(request);
    const canReview = Boolean(staff && canAccessCase(staff, record));
    if (!canReview) return Response.json({ case: publicCaseRecord(record), canReview: false });

    // Photo bytes are served by the separately authorized photo route.
    return Response.json({
      case: { ...record, imageDataUrl: undefined, imageStoragePath: undefined },
      canReview: true,
    });
  } catch (error) {
    console.error("Could not read case", error);
    return Response.json({ error: "Case is unavailable right now." }, { status: 500 });
  }
}
