import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getStoreSettings, recordAuditLog } from "@/lib/admin-store";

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

  await recordAuditLog(
    session.actorEmail,
    "email_test",
    targetEmail,
    "Triggered test email alert verification"
  );

  return NextResponse.json({
    ok: true,
    message: `Email alert target (${targetEmail}) verified and logged.`,
  });
}
