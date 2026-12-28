import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "rose_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function getSigningKey(): string | null {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret || secret.trim().length < 4) return null;
  return `${secret}:rose-admin-v1`;
}

function signPayload(payload: string, key: string): string {
  return createHmac("sha256", key).update(payload).digest("hex");
}

export function createAdminSessionToken(): string | null {
  const key = getSigningKey();
  if (!key) return null;
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = `rose-admin.${expiresAt}`;
  const sig = signPayload(payload, key);
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const key = getSigningKey();
  if (!key) return false;

  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "rose-admin") return false;

  const expiresAt = Number(parts[1]);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return false;
  }

  const payload = `${parts[0]}.${parts[1]}`;
  const expectedSig = signPayload(payload, key);
  const sigBuf = Buffer.from(parts[2], "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (sigBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(sigBuf, expectedBuf);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}