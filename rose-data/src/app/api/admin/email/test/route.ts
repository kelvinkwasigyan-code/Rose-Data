import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getStoreSettings, recordAuditLog } from "@/lib/admin-store";
import { sendResendAlert } from "@/lib/resend";

export async function POST() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const settings = await getStoreSettings();
  const targetEmail = settings.alertEmail?.trim();
  if (!targetEmail) {
    return NextResponse.json(
      { error: "Set an Alert Email address in Settings first." },
      { status: 400 }
    );
  }

  const result = await sendResendAlert(
    "security",
    "Test Resend Email Alert",
    [
      "This is a test notification from Rose Data Operations.",
      `Recipient: ${targetEmail}`,
      `Triggered by: ${session.actorEmail}`,
    ],
    { force: true }
  );

  if (!result.sent) {
    return NextResponse.json(
      { ok: false, error: result.reason ?? "Failed to send Resend email." },
      { status: 400 }
    );
  }

  await recordAuditLog(
    session.actorEmail,
    "email_test",
    targetEmail,
    "Sent test Resend notification email"
  );

  return NextResponse.json({
    ok: true,
    message: `Test Resend email sent to ${targetEmail}!`,
  });
}
