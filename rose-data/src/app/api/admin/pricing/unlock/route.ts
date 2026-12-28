import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import {
  ADMIN_PRICING_UNLOCK_COOKIE,
  createPricingUnlockToken,
  getAdminSession,
  isPricingUnlocked,
} from "@/lib/admin-auth";
import { recordAuditLog } from "@/lib/admin-store";

export async function GET() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const unlocked = await isPricingUnlocked();
  return NextResponse.json({ unlocked });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    password?: string;
  };
  const configured = process.env.ADMIN_PASSWORD;
  if (!configured) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD is not configured." },
      { status: 500 }
    );
  }

  const suppliedBuf = Buffer.from(body.password ?? "", "utf8");
  const expectedBuf = Buffer.from(configured, "utf8");
  const valid =
    suppliedBuf.length === expectedBuf.length &&
    timingSafeEqual(suppliedBuf, expectedBuf);

  if (!valid) {
    return NextResponse.json(
      { error: "Incorrect admin password." },
      { status: 401 }
    );
  }

  const token = createPricingUnlockToken();
  if (!token) {
    return NextResponse.json(
      { error: "Unable to create pricing unlock token." },
      { status: 500 }
    );
  }

  await recordAuditLog(
    session.actorEmail,
    "pricing_unlock",
    "Pricing Editor",
    "Unlocked bundle pricing editor for 15 minutes"
  );

  const response = NextResponse.json({ unlocked: true });
  response.cookies.set(ADMIN_PRICING_UNLOCK_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 15,
  });
  return response;
}
