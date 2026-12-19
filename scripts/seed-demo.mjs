const baseUrl = (process.env.KINETIC_TRACE_URL || "http://localhost:3000").replace(/\/$/, "");
const accessToken = process.env.KINETIC_ADMIN_ACCESS_TOKEN;

if (!accessToken) {
  console.error("Set KINETIC_ADMIN_ACCESS_TOKEN to an authenticated non-demo administrator access token.");
  process.exit(1);
}

const response = await fetch(`${baseUrl}/api/admin/seed-demo`, {
  method: "POST",
  headers: { Authorization: `Bearer ${accessToken}` },
});

const payload = await response.json().catch(() => ({}));
if (!response.ok) {
  console.error(payload.error || `Seed request failed with HTTP ${response.status}.`);
  process.exit(1);
}

console.log(payload.message || "Demo seeding completed.");
console.log(`Inserted ${payload.inserted ?? 0} new demo records.`);
