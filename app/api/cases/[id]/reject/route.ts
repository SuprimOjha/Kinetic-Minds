import { z } from "zod";
import { getCase, updateCase } from "@/lib/repository";
import { canAccessCase, getStaffSession } from "@/lib/staff-auth";

const rejectSchema = z.object({ reason: z.string().trim().min(5).max(1200) });

type CaseRouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: CaseRouteContext) {
  const staff = await getStaffSession(request);
  if (!staff) return Response.json({ error: "Officer sign-in is required to reject a case." }, { status: 401 });

  const { id } = await context.params;
  const current = await getCase(id);
  if (!current) return Response.json({ error: "Case not found." }, { status: 404 });
  if (!canAccessCase(staff, current)) return Response.json({ error: "You are not authorized to review this case." }, { status: 403 });

  const parsed = rejectSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Provide a reason for rejecting this case." }, { status: 400 });
  if (current.status === "approved") return Response.json({ error: "An approved notice cannot be rejected. Use the authority's correction process." }, { status: 409 });
  if (current.status === "rejected") return Response.json({ error: "This case has already been rejected." }, { status: 409 });

  const actor = staff.displayName || staff.email || staff.userId;
  const record = await updateCase(id, (latest) => {
    if (latest.status === "approved" || latest.status === "rejected") return latest;
    const at = new Date().toISOString();
    return {
      ...latest,
      status: "rejected",
      verificationNote: parsed.data.reason,
      timeline: [...latest.timeline, { status: "rejected", at, note: `Case rejected by authenticated officer ${actor}: ${parsed.data.reason}` }],
    };
  });
  if (!record) return Response.json({ error: "Case not found." }, { status: 404 });
  if (record.status !== "rejected") return Response.json({ error: "The case changed before rejection. Refresh and review it again." }, { status: 409 });
  return Response.json({ case: record });
}
