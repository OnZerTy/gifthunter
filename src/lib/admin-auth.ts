import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "gh_admin";
const MAX_AGE = 60 * 60 * 8;

/** Mot de passe admin : variable ADMIN_PASSWORD obligatoire en production. */
export function adminPassword(): string | null {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  return process.env.NODE_ENV === "production" ? null : "admin-demo";
}

function secret() {
  return process.env.ADMIN_SECRET ?? `${adminPassword() ?? "x"}::gifthunter`;
}

function sign(value: string) {
  return crypto.createHmac("sha256", secret()).update(value).digest("base64url");
}

export function checkPassword(input: string): boolean {
  const pwd = adminPassword();
  if (!pwd) return false;
  const a = Buffer.from(sign(input));
  const b = Buffer.from(sign(pwd));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function createSession() {
  const exp = Date.now() + MAX_AGE * 1000;
  const token = `${exp}.${sign(String(exp))}`;
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: MAX_AGE, path: "/" });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = sign(exp);
  return expected.length === sig.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
