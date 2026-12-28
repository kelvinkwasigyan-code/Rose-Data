import { NextResponse } from "next/server";
import { getAdminSession, listActiveAdminSessions } from "@/lib/admin-auth";
import { getStoreSettings, recordAuditLog, saveStoreSettings } from "@/lib/admin-store";

export async function GET() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const [settings, sessions] = await Promise.all([
    getStoreSettings(),
    listActiveAdminSessions(session.sessionId),
  ]);

  return NextResponse.json({
    dispatchLocked: settings.dispatchLocked,
    dispatchLockReason: settings.dispatchLockReason,
    maintenanceMode: settings.maintenanceMode,
    alertSecurity: settings.alertSecurity,
    alertFailed: settings.alertFailed,
    alertLowStock: settings.alertLowStock,
    hasPinConfigured: Boolean(settings.adminPinHash),
    sessions,
  });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    dispatchLocked?: boolean;
    dispatchLockReason?: string;
    alertSecurity?: boolean;
  };

  const updated = await saveStoreSettings({
    ...(body.dispatchLocked !== undefined
      ? { dispatchLocked: body.dispatchLocked }
      : {}),
    ...(body.dispatchLockReason !== undefined
      ? { dispatchLockReason: body.dispatchLockReason }
      : {}),
    ...(body.alertSecurity !== undefined
      ? { alertSecurity: body.alertSecurity }
      : {}),
  });

  await recordAuditLog(
    session.actorEmail,
    "security_update",
    "Security Center",
    body.dispatchLocked !== undefined
      ? `Dispatch killswitch ${body.dispatchLocked ? "ENABLED" : "DISABLED"}`
      : "Updated security alert preferences"
  );

  return NextResponse.json({
    ok: true,
    dispatchLocked: updated.dispatchLocked,
    dispatchLockReason: updated.dispatchLockReason,
    alertSecurity: updated.alertSecurity,
  });
}
