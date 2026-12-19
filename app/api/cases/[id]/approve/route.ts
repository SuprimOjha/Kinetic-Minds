import { getCase, updateCase } from "@/lib/repository";
import { canAccessCase, getStaffSession } from "@/lib/staff-auth";

type CaseRouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: CaseRouteContext) {
  const staff = await getStaffSession(request);
  if (!staff) return Response.json({ error: "Officer sign-in is required to approve a notice." }, { status: 401 });

  const { id } = await context.params;
  const current = await getCase(id);
  if (!current) return Response.json({ error: "Case not found." }, { status: 404 });
  if (!canAccessCase(staff, current)) return Response.json({ error: "You are not authorized to review this case." }, { status: 403 });
  if (!current.notice || current.notice.status !== "draft" || current.status !== "notice drafted") {
    return Response.json({ error: "Only a drafted notice on a notice-drafted case can be approved." }, { status: 409 });
  }

  const approver = staff.displayName || staff.email || staff.userId;
  const record = await updateCase(id, (latest) => {
    if (!latest.notice || latest.notice.status !== "draft" || latest.status !== "notice drafted") return latest;
    const at = new Date().toISOString();
    return {
      ...latest,
      status: "approved",
      notice: { ...latest.notice, status: "approved", approver, approvedAt: at },
      timeline: [...latest.timeline, { status: "approved", at, note: `Notice draft approved by authenticated officer ${approver}; not externally sent.` }],
    };
  });
  if (!record) return Response.json({ error: "Case not found." }, { status: 404 });
  if (record.status !== "approved") return Response.json({ error: "The notice changed before approval. Refresh and review it again." }, { status: 409 });
  return Response.json({ case: record });
}
