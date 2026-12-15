import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

const cookieName = "crm_session";
function sign(value: string) {
  return createHmac("sha256", process.env.APP_SECRET || "unsafe-dev-secret").update(value).digest("hex");
}
export function createSessionToken(username: string) {
  const payload = `${username}:${Date.now() + 7 * 24 * 60 * 60 * 1000}`;
  return `${Buffer.from(payload).toString("base64url")}.${sign(payload)}`;
}
export function verifyToken(token: string) {
  try {
    const [encoded, signature] = token.split(".");
    const payload = Buffer.from(encoded, "base64url").toString();
    const expected = sign(payload);
    if (!signature || signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return false;
    const [username, expires] = payload.split(":");
    return username === process.env.ADMIN_USERNAME && Number(expires) > Date.now();
  } catch { return false; }
}
export async function isAuthenticated() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  return !!token && verifyToken(token);
}
export const SESSION_COOKIE = cookieName;
