import { z } from "zod";
import { getCase, updateCase } from "@/lib/repository";
import { canAccessCase, getStaffSession } from "@/lib/staff-auth";
import { draftText } from "@/lib/zai";

const editSchema = z.object({
  nepali: z.string().trim().min(20).max(5000),
  english: z.string().trim().min(20).max(5000),
});

type CaseRouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: CaseRouteContext) {
  const staff = await getStaffSession(request);
  if (!staff) return Response.json({ error: "Officer sign-in is required to draft a notice." }, { status: 401 });

  const { id } = await context.params;
  const record = await getCase(id);
  if (!record) return Response.json({ error: "Case not found." }, { status: 404 });
  if (!canAccessCase(staff, record)) return Response.json({ error: "You are not authorized to review this case." }, { status: 403 });
  if (record.status !== "verified") {
    return Response.json({ error: "Complete human verification before drafting a notice." }, { status: 409 });
  }
  const prompt = JSON.stringify({
    reportedObservation: record.text,
    location: record.place,
    observationTime: record.time,
    extractedFacts: record.extraction,
    evidenceSummary: record.evidenceSummary,
    authority: record.authority?.name,
    weatherAndGeographicContext: "For context only; not proof of responsibility.",
    requestedAction: "Review the report and, if appropriate, inspect or test.",
    instruction: "Do not name or accuse an industry; no guilt finding.",
  });
  try {
    const result = await draftText(prompt);
    const actor = staff.displayName || staff.email || staff.userId;
    const updated = await updateCase(id, (current) => {
      if (current.status !== "verified") return current;
      const notice = { ...result.value, status: "draft" as const };
      return {
        ...current,
        status: "notice drafted",
        notice,
        timeline: [...current.timeline, {
          status: "notice drafted",
          at: new Date().toISOString(),
          note: result.simulated
            ? `SIMULATED neutral notice draft prepared by ${actor}; human approval required.`
            : `AI notice draft prepared by ${actor} for human review.`,
        }],
      };
    });
    if (!updated || updated.status !== "notice drafted") {
      return Response.json({ error: "The case changed while the notice was being prepared. Refresh and retry." }, { status: 409 });
    }
    return Response.json({ case: updated, simulated: result.simulated });
  } catch (error) {
    console.error("Notice drafting failed", error);
    return Response.json({ error: "Could not draft a notice. No notice was sent." }, { status: 502 });
  }
}

export async function PATCH(request: Request, context: CaseRouteContext) {
  const staff = await getStaffSession(request);
  if (!staff) return Response.json({ error: "Officer sign-in is required to edit a notice." }, { status: 401 });

  const { id } = await context.params;
  const current = await getCase(id);
  if (!current) return Response.json({ error: "Case not found." }, { status: 404 });
  if (!canAccessCase(staff, current)) return Response.json({ error: "You are not authorized to review this case." }, { status: 403 });
  const parsed = editSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Please review both notice texts." }, { status: 400 });

  const record = await updateCase(id, (latest) => {
    if (!latest.notice || latest.notice.status !== "draft" || latest.status !== "notice drafted") return latest;
    return { ...latest, notice: { ...latest.notice, ...parsed.data } };
  });
  if (!record) return Response.json({ error: "Case not found." }, { status: 404 });
  if (!record.notice || record.notice.status !== "draft" || record.status !== "notice drafted") {
    return Response.json({ error: "Only an unapproved draft notice can be edited." }, { status: 409 });
  }
  return Response.json({ case: record });
}
