import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_LAST_ACTIVE_COOKIE,
  ADMIN_PIN_ENABLED_COOKIE,
  createAdminSessionToken,
  getAdminSession,
  hasValidAdminTokenIgnoringIdle,
  hashAdminPassword,
  verifyHashedOrEnvPassword,
} from "@/lib/admin-auth";
import {
  getStoreSettings,
  recordAuditLog,
  saveStoreSettings,
} from "@/lib/admin-store";
import {
  clearRateLimit,
  isRateLimited,
  recordFailedAttempt,
} from "@/lib/rate-limit";

const MAX_PIN_ATTEMPTS = 5;
const PIN_WINDOW_MS = 15 * 60 * 1000;

function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

export async function GET() {
  const tokenCheck = await hasValidAdminTokenIgnoringIdle();
  if (!tokenCheck.valid) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const settings = await getStoreSettings();
  return NextResponse.json({
    hasPinConfigured: Boolean(settings.adminPinHash),
  });
}

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    pin?: string;
    confirmPin?: string;
  };

  const pin = (body.pin ?? "").trim();
  const confirmPin = (body.confirmPin ?? "").trim();

  if (!/^\d{6}$/.test(pin)) {
    return NextResponse.json(
      { error: "Code must be exactly 6 digits." },
      { status: 400 }
    );
  }

  if (pin !== confirmPin) {
    return NextResponse.json(
      { error: "6-digit codes do not match." },
      { status: 400 }
    );
  }

  const adminPinHash = hashAdminPassword(pin);
  await saveStoreSettings({ adminPinHash });

  await recordAuditLog(
    session.actorEmail,
    "security_pin_update",
    "Security Center",
    "Updated 6-digit idle unlock code"
  );

  const response = NextResponse.json({ ok: true, hasPinConfigured: true });
  response.cookies.set(ADMIN_PIN_ENABLED_COOKIE, "1", {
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

export async function POST(request: Request) {
  const tokenCheck = await hasValidAdminTokenIgnoringIdle();
  if (!tokenCheck.valid) {
    return NextResponse.json(
      { error: "Session expired. Please sign in again." },
      { status: 401 }
    );
  }

  const ip = getClientIp(request);
  const rateKey = `admin_pin:${ip}`;
  if (await isRateLimited(rateKey, MAX_PIN_ATTEMPTS)) {
    return NextResponse.json(
      { error: "Too many failed attempts. Try again in 15 minutes or sign in with password." },
      { status: 429 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as { pin?: string };
  const pin = (body.pin ?? "").trim();
  if (!/^\d{6}$/.test(pin)) {
    return NextResponse.json(
      { error: "Enter your 6-digit unlock code." },
      { status: 400 }
    );
  }

  const settings = await getStoreSettings();
  if (!settings.adminPinHash) {
    return NextResponse.json(
      { error: "No 6-digit unlock code configured." },
      { status: 400 }
    );
  }

  const valid = verifyHashedOrEnvPassword(pin, settings.adminPinHash);
  if (!valid) {
    await recordFailedAttempt(rateKey, PIN_WINDOW_MS);

    return NextResponse.json(
      { error: "Incorrect 6-digit code." },
      { status: 401 }
    );
  }

  await clearRateLimit(rateKey);
  const response = NextResponse.json({ unlocked: true });
  response.cookies.set(ADMIN_LAST_ACTIVE_COOKIE, String(Date.now()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  response.cookies.set(ADMIN_PIN_ENABLED_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  if (tokenCheck.sessionId !== "supabase-session") {
    const refreshed = createAdminSessionToken(
      tokenCheck.actorEmail,
      tokenCheck.sessionId
    );
    if (refreshed) {
      response.cookies.set(ADMIN_COOKIE_NAME, refreshed.token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
      });
    }
  }

  return response;
}

export async function DELETE() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  await saveStoreSettings({ adminPinHash: "" });
  await recordAuditLog(
    session.actorEmail,
    "security_pin_removed",
    "Security Center",
    "Removed 6-digit idle unlock code"
  );

  const response = NextResponse.json({ ok: true, hasPinConfigured: false });
  response.cookies.delete(ADMIN_PIN_ENABLED_COOKIE);
  return response;
}
