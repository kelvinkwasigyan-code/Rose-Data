import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_LAST_ACTIVE_COOKIE,
  ADMIN_PRICING_UNLOCK_COOKIE,
  createAdminSessionToken,
  getAdminSession,
  registerAdminSession,
  SUPABASE_ACCESS_COOKIE,
  verifyHashedOrEnvPassword,
} from "@/lib/admin-auth";
import { getStoreSettings } from "@/lib/admin-store";
import { sendResendAlert } from "@/lib/resend";
import { sendTelegramAlert } from "@/lib/telegram";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

export async function GET() {
  const session = await getAdminSession();
  return NextResponse.json({
    authenticated: session.authenticated,
    actorEmail: session.actorEmail || null,
  });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const now = Date.now();
  const record = failedAttempts.get(ip);

  if (record && now < record.resetAt && record.count >= MAX_ATTEMPTS) {
    const lockLines = [
      `IP: ${ip}`,
      "5+ failed login attempts in 15 minutes",
    ];
    void sendTelegramAlert("security", "Admin Login Rate-Limited", lockLines);
    void sendResendAlert("security", "Admin Login Rate-Limited", lockLines);
    return NextResponse.json(
      { error: "Too many failed attempts. Try again in 15 minutes." },
      { status: 429 }
    );
  }

  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const email = body.email?.trim();
  const password = body.password ?? "";

  // 1. Supabase Auth login when email is provided
  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const sbAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (email && sbUrl && sbAnon) {
    const sbClient = createClient(sbUrl, sbAnon, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await sbClient.auth.signInWithPassword({
      email,
      password,
    });
    const role =
      (data.user?.app_metadata?.role as string | undefined) ||
      (data.user?.user_metadata?.role as string | undefined);

    if (!error && data.session && role === "admin") {
      failedAttempts.delete(ip);
      const response = NextResponse.json({
        authenticated: true,
        actorEmail: data.user?.email ?? email,
      });
      response.cookies.set(SUPABASE_ACCESS_COOKIE, data.session.access_token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 4,
      });
      response.cookies.set(ADMIN_LAST_ACTIVE_COOKIE, String(Date.now()), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 4,
      });
      return response;
    }

    if (!error && data.user && role !== "admin") {
      return NextResponse.json(
        { error: "Account does not have the admin role." },
        { status: 403 }
      );
    }
  }

  // 2. Stored hash or ADMIN_PASSWORD fallback check
  const settings = await getStoreSettings();
  if (!settings.adminPasswordHash && !process.env.ADMIN_PASSWORD) {
    return NextResponse.json(
      {
        error:
          "Invalid credentials or ADMIN_PASSWORD not configured in .env.local.",
      },
      { status: 401 }
    );
  }

  const valid = verifyHashedOrEnvPassword(password, settings.adminPasswordHash);

  if (!valid) {
    const current =
      record && now < record.resetAt
        ? { count: record.count + 1, resetAt: record.resetAt }
        : { count: 1, resetAt: now + WINDOW_MS };
    failedAttempts.set(ip, current);

    return NextResponse.json(
      { error: "Incorrect admin credentials." },
      { status: 401 }
    );
  }

  failedAttempts.delete(ip);
  const actorEmail = email || "admin@rosedata.gh";
  const created = createAdminSessionToken(actorEmail);
  if (!created) {
    return NextResponse.json(
      { error: "Unable to create admin session." },
      { status: 500 }
    );
  }

  await registerAdminSession({
    id: created.sessionId,
    actorEmail,
    ipAddress: ip,
    userAgent: request.headers.get("user-agent") || "Browser",
    expiresAt: created.expiresAt,
  });

  const response = NextResponse.json({ authenticated: true, actorEmail });
  const loginLines = [`Actor: ${actorEmail}`, `IP: ${ip}`];
  void sendTelegramAlert("security", "Admin Signed In", loginLines);
  void sendResendAlert("security", "Admin Signed In", loginLines);
  response.cookies.set(ADMIN_COOKIE_NAME, created.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 4,
  });
  response.cookies.set(ADMIN_LAST_ACTIVE_COOKIE, String(Date.now()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 4,
  });

  return response;
}

export async function PATCH() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  const response = NextResponse.json({ authenticated: true });
  response.cookies.set(ADMIN_LAST_ACTIVE_COOKIE, String(Date.now()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 4,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.delete(ADMIN_COOKIE_NAME);
  response.cookies.delete(SUPABASE_ACCESS_COOKIE);
  response.cookies.delete(ADMIN_PRICING_UNLOCK_COOKIE);
  response.cookies.delete(ADMIN_LAST_ACTIVE_COOKIE);
  return response;
}