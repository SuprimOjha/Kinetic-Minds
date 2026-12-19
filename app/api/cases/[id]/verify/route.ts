import { z } from "zod";
import { getCase, updateCase } from "@/lib/repository";
import { canAccessCase, getStaffSession } from "@/lib/staff-auth";

const verifySchema = z.object({
  note: z.string().trim().min(3).max(1200),
  checklist: z.array(z.object({ item: z.string().trim().min(1).max(160), checked: z.boolean() })).length(4),
});

export async function POST(request: Request, context: RouteContext<"/api/cases/[id]/verify">) {
  const staff = await getStaffSession(request);
  if (!staff) return Response.json({ error: "Officer sign-in is required to verify a case." }, { status: 401 });

  const { id } = await context.params;
  const current = await getCase(id);
  if (!current) return Response.json({ error: "Case not found." }, { status: 404 });
  if (!canAccessCase(staff, current)) return Response.json({ error: "You are not authorized to review this case." }, { status: 403 });
  if (current.status === "approved" || current.status === "rejected") {
    return Response.json({ error: "Approved or rejected cases cannot be re-verified through this workflow." }, { status: 409 });
  }

  const parsed = verifySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Add a verification note and all checklist items." }, { status: 400 });
  const allChecked = parsed.data.checklist.every((item) => item.checked);
  if (!allChecked) return Response.json({ error: "Complete all verification checks before saving verification." }, { status: 400 });

  const actor = staff.displayName || staff.email || staff.userId;
  const record = await updateCase(id, (latest) => ({
    ...latest,
    status: "verified",
    verification: parsed.data.checklist,
    verificationNote: parsed.data.note,
    timeline: latest.status === "verified"
      ? latest.timeline
      : [...latest.timeline, { status: "verified", at: new Date().toISOString(), note: `Human verification completed by authenticated officer ${actor}.` }],
  }));
  return record
    ? Response.json({ case: record })
    : Response.json({ error: "Case not found." }, { status: 404 });
}
