import { z } from "zod";
import { updateCase } from "@/lib/repository";

const verifySchema = z.object({
  note: z.string().trim().min(3).max(1200),
  checklist: z.array(z.object({ item: z.string(), checked: z.boolean() })).length(3),
});

export async function POST(request: Request, context: RouteContext<"/api/cases/[id]/verify">) {
  const { id } = await context.params;
  const parsed = verifySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Add a verification note and all checklist items." }, { status: 400 });
  const record = await updateCase(id, (current) => {
    const allChecked = parsed.data.checklist.every((item) => item.checked);
    const status = allChecked ? "verified" : current.status;
    return {
      ...current,
      status,
      verification: parsed.data.checklist,
      verificationNote: parsed.data.note,
      timeline: allChecked && current.status !== "verified"
        ? [...current.timeline, { status, at: new Date().toISOString(), note: "Human verification completed." }]
        : current.timeline,
    };
  });
  return record
    ? Response.json({ case: record })
    : Response.json({ error: "Case not found." }, { status: 404 });
}
