import { getStaffSession } from "@/lib/staff-auth";

export async function GET(request: Request) {
  const staff = await getStaffSession(request);
  return Response.json({
    authenticated: Boolean(staff),
    officer: staff ? {
      userId: staff.userId,
      email: staff.email,
      role: staff.role,
      authorityId: staff.authorityId,
      isDemo: staff.isDemo,
      displayName: staff.displayName,
    } : null,
  });
}
