import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { clearAuditLogs, recordAuditLog } from "@/lib/admin-store";

export async function DELETE() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  await clearAuditLogs();
  await recordAuditLog(
    session.actorEmail,
    "audit_cleared",
    "Audit Logs",
    "Cleared previous audit log history"
  );
  return NextResponse.json({ ok: true });
}
