import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "fv_session";
const MAX_AGE = 60 * 60 * 8;

function sign(value: string) {
  return crypto.createHmac("sha256", process.env.SESSION_SECRET ?? "").update(value).digest("hex");
}

export function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export function createToken(maxAge: number = MAX_AGE) {
  const exp = String(Date.now() + maxAge * 1000);
  return exp + "." + sign(exp);
}

export async function isLoggedIn() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;

  const [exp, mac] = token.split(".");
  if (!exp || !mac) return false;
  if (!safeEqual(mac, sign(exp))) return false;

  return Number(exp) > Date.now();
}

export { COOKIE, MAX_AGE };
export const REMEMBER_AGE = 60 * 60 * 24 * 30;

export async function requireLogin() {
  if (!(await isLoggedIn())) redirect("/admin/login");
}