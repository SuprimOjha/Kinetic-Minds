import { listCases } from "@/lib/repository";
import { canAccessCase, getStaffSession, publicCaseRecord } from "@/lib/staff-auth";

export async function GET(request: Request) {
  try {
    const cases = await listCases();
    const staff = await getStaffSession(request);
    const visible = staff
      ? cases.filter((record) => canAccessCase(staff, record))
      : cases;
    const summaries = visible.map((record) => {
      if (!staff || !canAccessCase(staff, record)) {
        const safe = publicCaseRecord(record);
        delete safe.imageDataUrl;
        return safe;
      }
      const summary = { ...record };
      delete summary.imageDataUrl;
      return summary;
    });
    return Response.json({ cases: summaries });
  } catch (error) {
    console.error("Could not read case repository", error);
    return Response.json({ error: "Cases are unavailable right now." }, { status: 500 });
  }
}
