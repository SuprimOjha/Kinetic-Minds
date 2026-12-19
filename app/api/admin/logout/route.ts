import { cookieHeader } from "@/lib/staff-auth";

export async function POST() {
  const response = Response.json({ signedOut: true });
  response.headers.append("Set-Cookie", cookieHeader("", 0));
  return response;
}
