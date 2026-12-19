import { getCase, updateCase } from "@/lib/repository";
import { draftText } from "@/lib/zai";
import { z } from "zod";

const editSchema = z.object({
  nepali: z.string().trim().min(20).max(5000),
  english: z.string().trim().min(20).max(5000),
});

export async function POST(_request: Request, context: RouteContext<"/api/cases/[id]/notice">) {
  const { id } = await context.params;
  const record = await getCase(id);
  if (!record) return Response.json({ error: "Case not found." }, { status: 404 });
  if (record.status !== "verified" && record.status !== "notice drafted") {
    return Response.json({ error: "Complete the human verification checklist before drafting a notice." }, { status: 409 });
  }

  export async function PATCH(request: Request, context: RouteContext<"/api/cases/[id]/notice">) {
    const { id } = await context.params;
    const parsed = editSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Please review both notice texts." }, { status: 400 });
    const record = await updateCase(id, (current) => {
      if (!current.notice || current.notice.status !== "draft") return current;
      return { ...current, notice: { ...current.notice, ...parsed.data } };
    });
    if (!record) return Response.json({ error: "Case not found." }, { status: 404 });
    if (!record.notice || record.notice.status !== "draft") return Response.json({ error: "Only a draft notice can be edited." }, { status: 409 });
    return Response.json({ case: record });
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
    const updated = await updateCase(id, (current) => {
      const notice = { ...result.value, status: "draft" as const };
      return {
        ...current,
        status: "notice drafted",
        notice,
        isDemo: current.isDemo || result.simulated,
        timeline: [...current.timeline, {
          status: "notice drafted",
          at: new Date().toISOString(),
          note: result.simulated ? "SIMULATED neutral notice draft prepared." : "AI notice draft prepared for human review.",
        }],
      };
    });
    return Response.json({ case: updated, simulated: result.simulated });
  } catch (error) {
    console.error("Notice drafting failed", error);
    return Response.json({ error: "Could not draft a notice. No notice was sent." }, { status: 502 });
  }
}
