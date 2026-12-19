import { z } from "zod";
import { updateCase } from "@/lib/repository";

const approveSchema = z.object({ approver: z.string().trim().min(2).max(120) });

export async function POST(request: Request, context: RouteContext<"/api/cases/[id]/approve">) {
  const { id } = await context.params;
  const parsed = approveSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter the human approver's name." }, { status: 400 });
  const record = await updateCase(id, (current) => {
    if (!current.notice || current.notice.status !== "draft") return current;
    const at = new Date().toISOString();
    return {
      ...current,
      status: "approved",
      notice: { ...current.notice, status: "approved", approver: parsed.data.approver, approvedAt: at },
      timeline: [...current.timeline, { status: "approved", at, note: `Notice draft approved by ${parsed.data.approver}; not externally sent.` }],
    };
  });
  if (!record) return Response.json({ error: "Case not found." }, { status: 404 });
  if (record.status !== "approved") return Response.json({ error: "Only a drafted notice can be approved." }, { status: 409 });
  return Response.json({ case: record });
}
