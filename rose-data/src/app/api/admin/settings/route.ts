import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getAuditLogs,
  getStoreSettings,
  recordAuditLog,
  saveStoreSettings,
} from "@/lib/admin-store";
import type { StorefrontSettings } from "@/lib/admin-types";

export async function GET() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const [settings, auditLogs] = await Promise.all([
    getStoreSettings(),
    getAuditLogs(),
  ]);
  return NextResponse.json({ settings, auditLogs });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request
    .json()
    .catch(() => ({}))) as Partial<StorefrontSettings>;
  const updated = await saveStoreSettings(body);

  await recordAuditLog(
    session.actorEmail,
    "settings_update",
    "Settings & Alerts",
    `Updated Paystack fee mode (${updated.paystackFeeMode}) & alert preferences`
  );

  return NextResponse.json({ settings: updated });
}