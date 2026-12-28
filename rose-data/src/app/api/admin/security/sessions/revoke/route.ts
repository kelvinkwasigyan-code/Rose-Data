import { NextResponse } from "next/server";
import { getAdminSession, revokeAdminSession } from "@/lib/admin-auth";
import { recordAuditLog } from "@/lib/admin-store";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    sessionId?: string;
  };
  if (!body.sessionId) {
    return NextResponse.json(
      { error: "sessionId is required." },
      { status: 400 }
    );
  }

  await revokeAdminSession(body.sessionId);
  await recordAuditLog(
    session.actorEmail,
    "session_revoked",
    body.sessionId,
    "Revoked active admin session"
  );

  return NextResponse.json({ ok: true });
}
