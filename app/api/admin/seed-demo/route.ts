import { seedDemoCases } from "@/lib/repository";
import { getStaffSession } from "@/lib/staff-auth";

export async function POST(request: Request) {
  const staff = await getStaffSession(request);
  if (!staff) return Response.json({ error: "Administrator sign-in is required." }, { status: 401 });
  if (staff.role !== "admin" || staff.isDemo) {
    return Response.json({ error: "Only a non-demo administrator can seed demo records." }, { status: 403 });
  }
  try {
    const inserted = await seedDemoCases();
    return Response.json({ inserted, message: "Demo seeding completed. Existing case IDs were left unchanged." });
  } catch (error) {
    console.error("Demo seed failed", error);
    return Response.json({ error: "Demo records could not be seeded." }, { status: 500 });
  }
}
