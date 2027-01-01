import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_LAST_ACTIVE_COOKIE,
  ADMIN_PIN_ENABLED_COOKIE,
  ADMIN_PRICING_UNLOCK_COOKIE,
  createAdminSessionToken,
  getAdminSession,
  listActiveAdminSessions,
  registerAdminSession,
  SUPABASE_ACCESS_COOKIE,
  verifyHashedOrEnvPassword,
} from "@/lib/admin-auth";
import { getStoreSettings } from "@/lib/admin-store";
import {
  clearRateLimit,
  isRateLimited,
  recordFailedAttempt,
} from "@/lib/rate-limit";
import { sendResendAlert } from "@/lib/resend";
import { sendTelegramAlert } from "@/lib/telegram";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

function getClientLocation(request: Request): string {
  const city = request.headers.get("x-vercel-ip-city")?.trim();
  const region = request.headers.get("x-vercel-ip-country-region")?.trim();
  const country = request.headers.get("x-vercel-ip-country")?.trim();
  const parts = [city, region, country].filter(Boolean);
  return parts.length > 0 ? decodeURIComponent(parts.join(", ")) : "";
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
  const rateKey = `admin_login:${ip}`;

  if (await isRateLimited(rateKey, MAX_ATTEMPTS)) {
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
      await clearRateLimit(rateKey);
      const response = NextResponse.json({
        authenticated: true,
        actorEmail: data.user?.email ?? email,
      });
      response.cookies.set(SUPABASE_ACCESS_COOKIE, data.session.access_token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
      });
      response.cookies.set(ADMIN_LAST_ACTIVE_COOKIE, String(Date.now()), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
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
    await recordFailedAttempt(rateKey, WINDOW_MS);

    return NextResponse.json(
      { error: "Incorrect admin credentials." },
      { status: 401 }
    );
  }

  await clearRateLimit(rateKey);
  const actorEmail = email || "admin@rosedata.gh";
  const created = createAdminSessionToken(actorEmail);
  if (!created) {
    return NextResponse.json(
      { error: "Unable to create admin session." },
      { status: 500 }
    );
  }

  const previousSessions = await listActiveAdminSessions();
  const lastSession = previousSessions[0];
  const location = getClientLocation(request);
  const ipChanged = Boolean(lastSession && lastSession.ipAddress !== ip);
  const isFirstSession = previousSessions.length === 0;

  await registerAdminSession({
    id: created.sessionId,
    actorEmail,
    ipAddress: ip,
    userAgent: request.headers.get("user-agent") || "Browser",
    expiresAt: created.expiresAt,
  });

  const response = NextResponse.json({ authenticated: true, actorEmail });
  if (isFirstSession || ipChanged) {
    const loginLines = [
      `Actor: ${actorEmail}`,
      ...(location ? [`Location: ${location}`] : []),
      `IP: ${ip}`,
    ];
    await Promise.allSettled([
      sendTelegramAlert(
        "security",
        ipChanged ? "Admin Signed In (New Location)" : "Admin Signed In",
        loginLines
      ),
      sendResendAlert(
        "security",
        ipChanged ? "Admin Signed In (New Location)" : "Admin Signed In",
        loginLines
      ),
    ]);
  }
  response.cookies.set(ADMIN_COOKIE_NAME, created.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  response.cookies.set(ADMIN_LAST_ACTIVE_COOKIE, String(Date.now()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  if (settings.adminPinHash) {
    response.cookies.set(ADMIN_PIN_ENABLED_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
  }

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