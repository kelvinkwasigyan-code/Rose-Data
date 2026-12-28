import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getSupabaseAdmin } from "./supabase";

export const ADMIN_COOKIE_NAME = "rose_admin_session";
export const SUPABASE_ACCESS_COOKIE = "rose_sb_access_token";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function getSigningKey(): string | null {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret || secret.trim().length < 4) return null;
  return `${secret}:rose-admin-v1`;
}

function signPayload(payload: string, key: string): string {
  return createHmac("sha256", key).update(payload).digest("hex");
}

export function createAdminSessionToken(email = "admin@rosedata.gh"): string | null {
  const key = getSigningKey();
  if (!key) return null;
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const safeEmail = Buffer.from(email, "utf8").toString("base64url");
  const payload = `rose-admin.${expiresAt}.${safeEmail}`;
  const sig = signPayload(payload, key);
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string | undefined
): { valid: boolean; actorEmail?: string } {
  if (!token) return { valid: false };
  const key = getSigningKey();
  if (!key) return { valid: false };

  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== "rose-admin") {
    return { valid: false };
  }

  const expiresAt = Number(parts[1]);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return { valid: false };
  }

  const payload = `${parts[0]}.${parts[1]}.${parts[2]}`;
  const expectedSig = signPayload(payload, key);
  const sigBuf = Buffer.from(parts[3], "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (sigBuf.length !== expectedBuf.length) return { valid: false };
  if (!timingSafeEqual(sigBuf, expectedBuf)) return { valid: false };

  const actorEmail = Buffer.from(parts[2], "base64url").toString("utf8");
  return { valid: true, actorEmail };
}

export async function getAdminSession(): Promise<{
  authenticated: boolean;
  actorEmail: string;
}> {
  const cookieStore = await cookies();

  // 1. Check Supabase Auth access token + admin role if present
  const sbToken = cookieStore.get(SUPABASE_ACCESS_COOKIE)?.value;
  if (sbToken) {
    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { data, error } = await supabase.auth.getUser(sbToken);
      const user = data?.user;
      const role =
        (user?.app_metadata?.role as string | undefined) ||
        (user?.user_metadata?.role as string | undefined);
      if (!error && user && role === "admin") {
        return {
          authenticated: true,
          actorEmail: user.email ?? "admin@rosedata.gh",
        };
      }
    }
  }

  // 2. Fallback to signed HTTP-only admin session cookie
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const verified = verifyAdminSessionToken(token);
  if (verified.valid) {
    return {
      authenticated: true,
      actorEmail: verified.actorEmail ?? "admin@rosedata.gh",
    };
  }

  return { authenticated: false, actorEmail: "" };
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const session = await getAdminSession();
  return session.authenticated;
}