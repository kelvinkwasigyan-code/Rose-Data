import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  getPublicVapidKey,
  isWebPushConfigured,
  removePushSubscription,
  savePushSubscription,
  type PushRole,
} from "@/lib/web-push";

export async function GET() {
  return NextResponse.json({
    configured: isWebPushConfigured(),
    publicKey: getPublicVapidKey(),
  });
}

export async function POST(request: Request) {
  let body: {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
    role?: string;
  };

  try {
    body = (await request.json()) as {
      endpoint?: string;
      keys?: { p256dh?: string; auth?: string };
      role?: string;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const endpoint = body.endpoint?.trim();
  const p256dh = body.keys?.p256dh?.trim();
  const auth = body.keys?.auth?.trim();

  if (!endpoint || !p256dh || !auth) {
    return NextResponse.json(
      { error: "Subscription endpoint and keys are required." },
      { status: 400 }
    );
  }

  let role: PushRole = "customer";
  if (body.role === "admin" && (await isAdminAuthenticated())) {
    role = "admin";
  }

  await savePushSubscription({
    endpoint,
    p256dh,
    auth,
    role,
  });

  return NextResponse.json({ ok: true, role });
}

export async function DELETE(request: Request) {
  let body: { endpoint?: string };
  try {
    body = (await request.json()) as { endpoint?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const endpoint = body.endpoint?.trim();
  if (!endpoint) {
    return NextResponse.json(
      { error: "endpoint is required." },
      { status: 400 }
    );
  }

  await removePushSubscription(endpoint);
  return NextResponse.json({ ok: true });
}
