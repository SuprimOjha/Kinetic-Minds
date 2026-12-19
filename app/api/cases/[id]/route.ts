import { getCase } from "@/lib/repository";
import { canAccessCase, getStaffSession, publicCaseRecord } from "@/lib/staff-auth";
import { createSignedPhotoUrl } from "@/lib/storage";

type CaseRouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: CaseRouteContext) {
  const { id } = await context.params;
  try {
    const record = await getCase(id);
    if (!record) return Response.json({ error: "Case not found." }, { status: 404 });

    const staff = await getStaffSession(request);
    const canReview = Boolean(staff && canAccessCase(staff, record));
    if (!canReview) return Response.json({ case: publicCaseRecord(record), canReview: false });

    let officerRecord = record;
    if (record.imageStoragePath) {
      try {
        officerRecord = { ...record, imageDataUrl: await createSignedPhotoUrl(record.imageStoragePath) };
      } catch (error) {
        console.error("Could not sign private case photo", error);
        officerRecord = { ...record, imageDataUrl: undefined };
      }
    }
    return Response.json({ case: officerRecord, canReview: true });
  } catch (error) {
    console.error("Could not read case", error);
    return Response.json({ error: "Case is unavailable right now." }, { status: 500 });
  }
}
