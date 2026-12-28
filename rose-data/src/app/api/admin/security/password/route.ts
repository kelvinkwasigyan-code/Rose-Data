import { NextResponse } from "next/server";
import {
  getAdminSession,
  hashAdminPassword,
  verifyHashedOrEnvPassword,
} from "@/lib/admin-auth";
import {
  getStoreSettings,
  recordAuditLog,
  saveStoreSettings,
} from "@/lib/admin-store";
import { sendResendAlert } from "@/lib/resend";
import { sendTelegramAlert } from "@/lib/telegram";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    currentPassword?: string;
    newPassword?: string;
  };

  const currentPassword = body.currentPassword ?? "";
  const newPassword = body.newPassword?.trim() ?? "";

  if (newPassword.length < 8) {
    return NextResponse.json(
      { error: "New password must be at least 8 characters." },
      { status: 400 }
    );
  }

  const settings = await getStoreSettings();
  const valid = verifyHashedOrEnvPassword(
    currentPassword,
    settings.adminPasswordHash
  );
  if (!valid) {
    return NextResponse.json(
      { error: "Current password is incorrect." },
      { status: 401 }
    );
  }

  const adminPasswordHash = hashAdminPassword(newPassword);
  await saveStoreSettings({ adminPasswordHash });
  await recordAuditLog(
    session.actorEmail,
    "password_changed",
    "Admin Security",
    "Updated Admin Console password"
  );

  const lines = [
    `Actor: ${session.actorEmail}`,
    "Admin Console password was changed via Security Center.",
  ];
  void sendTelegramAlert("security", "Admin Password Changed", lines);
  void sendResendAlert("security", "Admin Password Changed", lines);

  return NextResponse.json({
    ok: true,
    message: "Admin password updated successfully.",
  });
}
