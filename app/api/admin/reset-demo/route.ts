import { resetDemoCases } from "@/lib/repository";
import { getStaffSession } from "@/lib/staff-auth";

export async function POST(request: Request) {
  const staff = await getStaffSession(request);
  if (!staff) return Response.json({ error: "Administrator sign-in is required." }, { status: 401 });
  if (staff.role !== "admin" || staff.isDemo) {
    return Response.json({ error: "Only a non-demo administrator can reset demo records." }, { status: 403 });
  }
  try {
    const deleted = await resetDemoCases();
    return Response.json({ deleted, message: "Demo records were reset. Existing non-demo records were not changed." });
  } catch (error) {
    console.error("Demo reset failed", error);
    return Response.json({ error: "Demo data could not be reset." }, { status: 500 });
  }
}
