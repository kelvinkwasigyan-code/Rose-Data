import {
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import type { AdminSessionRecord } from "./admin-types";
import { getSupabaseAdmin } from "./supabase";

export const ADMIN_COOKIE_NAME = "rose_admin_session";
export const SUPABASE_ACCESS_COOKIE = "rose_sb_access_token";
export const ADMIN_PRICING_UNLOCK_COOKIE = "rose_admin_pricing_unlock";
export const ADMIN_LAST_ACTIVE_COOKIE = "rose_admin_last_active";
export const ADMIN_PIN_ENABLED_COOKIE = "rose_admin_pin_enabled";
export const ADMIN_IDLE_TIMEOUT_MS = 1000 * 60 * 15; // 15 minutes
export const ADMIN_PIN_IDLE_TIMEOUT_MS = 1000 * 60 * 60; // 1 hour
const SESSION_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours
const PRICING_UNLOCK_TTL_MS = 1000 * 60 * 15; // 15 minutes

const revokedSessionIds = new Set<string>();
let memorySessions: AdminSessionRecord[] = [];

export function getAdminSecretSlug(): string {
  const raw = process.env.ADMIN_SECRET_PATH?.trim() || "rose-ops-console";
  return raw.replace(/^\/+|\/+$/g, "") || "rose-ops-console";
}

export function getAdminBasePath(): string {
  return `/${getAdminSecretSlug()}`;
}

export function hashAdminPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyHashedOrEnvPassword(
  supplied: string,
  storedHash?: string
): boolean {
  if (storedHash && storedHash.startsWith("scrypt$")) {
    const parts = storedHash.split("$");
    if (parts.length === 3) {
      const derived = scryptSync(supplied, parts[1], 64);
      const expected = Buffer.from(parts[2], "hex");
      if (derived.length === expected.length) {
        return timingSafeEqual(derived, expected);
      }
    }
  }

  const configured = process.env.ADMIN_PASSWORD;
  if (!configured) return false;
  const suppliedBuf = Buffer.from(supplied, "utf8");
  const expectedBuf = Buffer.from(configured, "utf8");
  return (
    suppliedBuf.length === expectedBuf.length &&
    timingSafeEqual(suppliedBuf, expectedBuf)
  );
}

function getSigningKey(): string | null {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret || secret.trim().length < 4) return null;
  return `${secret}:rose-admin-v1`;
}

function signPayload(payload: string, key: string): string {
  return createHmac("sha256", key).update(payload).digest("hex");
}

export function createAdminSessionToken(
  email = "admin@rosedata.gh",
  sessionId: string = randomUUID()
): { token: string; sessionId: string; expiresAt: number } | null {
  const key = getSigningKey();
  if (!key) return null;
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const safeEmail = Buffer.from(email, "utf8").toString("base64url");
  const payload = `rose-admin.${expiresAt}.${safeEmail}.${sessionId}`;
  const sig = signPayload(payload, key);
  return { token: `${payload}.${sig}`, sessionId, expiresAt };
}

export function verifyAdminSessionToken(
  token: string | undefined
): { valid: boolean; actorEmail?: string; sessionId?: string } {
  if (!token) return { valid: false };
  const key = getSigningKey();
  if (!key) return { valid: false };

  const parts = token.split(".");
  if (parts.length !== 5 || parts[0] !== "rose-admin") {
    return { valid: false };
  }

  const expiresAt = Number(parts[1]);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return { valid: false };
  }

  const sessionId = parts[3];
  if (revokedSessionIds.has(sessionId)) {
    return { valid: false };
  }

  const payload = `${parts[0]}.${parts[1]}.${parts[2]}.${parts[3]}`;
  const expectedSig = signPayload(payload, key);
  const sigBuf = Buffer.from(parts[4], "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (sigBuf.length !== expectedBuf.length) return { valid: false };
  if (!timingSafeEqual(sigBuf, expectedBuf)) return { valid: false };

  const actorEmail = Buffer.from(parts[2], "base64url").toString("utf8");
  return { valid: true, actorEmail, sessionId };
}

export async function registerAdminSession(params: {
  id: string;
  actorEmail: string;
  ipAddress: string;
  userAgent: string;
  expiresAt: number;
}): Promise<void> {
  const record: AdminSessionRecord = {
    id: params.id,
    actorEmail: params.actorEmail,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent.slice(0, 120),
    revoked: false,
    expiresAt: new Date(params.expiresAt).toISOString(),
    createdAt: new Date().toISOString(),
  };

  memorySessions = [record, ...memorySessions].slice(0, 20);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("admin_sessions").upsert({
      id: record.id,
      actor_email: record.actorEmail,
      ip_address: record.ipAddress,
      user_agent: record.userAgent,
      revoked: false,
      expires_at: record.expiresAt,
    });
  }
}

export async function listActiveAdminSessions(
  currentSessionId?: string
): Promise<AdminSessionRecord[]> {
  const nowIso = new Date().toISOString();
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("admin_sessions")
      .select("id, actor_email, ip_address, user_agent, revoked, expires_at, created_at")
      .eq("revoked", false)
      .gt("expires_at", nowIso)
      .order("created_at", { ascending: false })
      .limit(20);

    if (!error && data && data.length > 0) {
      return data.map((row) => ({
        id: row.id as string,
        actorEmail: row.actor_email as string,
        ipAddress: row.ip_address as string,
        userAgent: row.user_agent as string,
        revoked: Boolean(row.revoked),
        expiresAt: row.expires_at as string,
        createdAt: row.created_at as string,
        current: Boolean(currentSessionId && row.id === currentSessionId),
      }));
    }
  }

  return memorySessions
    .filter((s) => !s.revoked && !revokedSessionIds.has(s.id) && s.expiresAt > nowIso)
    .map((s) => ({
      ...s,
      current: Boolean(currentSessionId && s.id === currentSessionId),
    }));
}

export async function revokeAdminSession(sessionId: string): Promise<void> {
  revokedSessionIds.add(sessionId);
  memorySessions = memorySessions.map((s) =>
    s.id === sessionId ? { ...s, revoked: true } : s
  );

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from("admin_sessions")
      .update({ revoked: true })
      .eq("id", sessionId);
  }
}

export function createPricingUnlockToken(): string | null {
  const key = getSigningKey();
  if (!key) return null;
  const expiresAt = Date.now() + PRICING_UNLOCK_TTL_MS;
  const payload = `rose-pricing.${expiresAt}`;
  const sig = signPayload(payload, key);
  return `${payload}.${sig}`;
}

export async function isPricingUnlocked(): Promise<boolean> {
  const key = getSigningKey();
  if (!key) return false;
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_PRICING_UNLOCK_COOKIE)?.value;
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "rose-pricing") return false;
  const expiresAt = Number(parts[1]);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) return false;
  const payload = `${parts[0]}.${parts[1]}`;
  const expectedSig = signPayload(payload, key);
  const sigBuf = Buffer.from(parts[2], "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(sigBuf, expectedBuf);
}

export async function hasValidAdminTokenIgnoringIdle(): Promise<{
  valid: boolean;
  actorEmail: string;
  sessionId?: string;
}> {
  const cookieStore = await cookies();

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
          valid: true,
          actorEmail: user.email ?? "admin@rosedata.gh",
          sessionId: "supabase-session",
        };
      }
    }
  }

  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const verified = verifyAdminSessionToken(token);
  if (verified.valid) {
    if (verified.sessionId) {
      const supabase = getSupabaseAdmin();
      if (supabase) {
        const { data } = await supabase
          .from("admin_sessions")
          .select("revoked")
          .eq("id", verified.sessionId)
          .maybeSingle();
        if (data?.revoked) {
          revokedSessionIds.add(verified.sessionId);
          return { valid: false, actorEmail: "" };
        }
      }
    }
    return {
      valid: true,
      actorEmail: verified.actorEmail ?? "admin@rosedata.gh",
      sessionId: verified.sessionId,
    };
  }

  return { valid: false, actorEmail: "" };
}

export async function getAdminSession(
  idleLimitMs?: number
): Promise<{
  authenticated: boolean;
  actorEmail: string;
  sessionId?: string;
}> {
  const cookieStore = await cookies();
  const effectiveIdleLimit =
    idleLimitMs ??
    (cookieStore.get(ADMIN_PIN_ENABLED_COOKIE)?.value === "1"
      ? ADMIN_PIN_IDLE_TIMEOUT_MS
      : ADMIN_IDLE_TIMEOUT_MS);
  const lastActiveRaw = cookieStore.get(ADMIN_LAST_ACTIVE_COOKIE)?.value;
  const lastActiveMs = lastActiveRaw ? Number(lastActiveRaw) : NaN;
  if (
    !Number.isFinite(lastActiveMs) ||
    Date.now() - lastActiveMs > effectiveIdleLimit
  ) {
    return { authenticated: false, actorEmail: "" };
  }

  const tokenCheck = await hasValidAdminTokenIgnoringIdle();
  if (tokenCheck.valid) {
    return {
      authenticated: true,
      actorEmail: tokenCheck.actorEmail,
      sessionId: tokenCheck.sessionId,
    };
  }

  return { authenticated: false, actorEmail: "" };
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const session = await getAdminSession();
  return session.authenticated;
}