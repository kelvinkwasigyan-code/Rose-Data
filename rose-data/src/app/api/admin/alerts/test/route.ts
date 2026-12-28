import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { recordAuditLog } from "@/lib/admin-store";
import { sendTelegramAlert } from "@/lib/telegram";

export async function POST() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const result = await sendTelegramAlert(
    "security",
    "Test Alert",
    [
      `Triggered by: ${session.actorEmail}`,
      "Your Rose Data Telegram admin alerts are connected!",
    ],
    { force: true }
  );

  await recordAuditLog(
    session.actorEmail,
    "telegram_test",
    "Telegram Bot",
    result.sent
      ? "Sent test Telegram alert"
      : `Test failed: ${result.reason ?? "Unknown error"}`
  );

  if (!result.sent) {
    return NextResponse.json(
      { ok: false, error: result.reason ?? "Failed to send alert." },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}