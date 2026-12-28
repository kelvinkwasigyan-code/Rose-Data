import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase";

interface BundleServerWebhookPayload {
  event?: string;
  data?: {
    reference?: string;
    external_reference?: string;
    status?: string;
    failure_reason?: string | null;
  };
}

export async function POST(request: Request) {
  const secret = process.env.BUNDLESERVER_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "BUNDLESERVER_WEBHOOK_SECRET is not configured." },
      { status: 500 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-bundleserver-signature") ?? "";
  const expected = createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");

  if (
    sigBuf.length !== expectedBuf.length ||
    !timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let payload: BundleServerWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as BundleServerWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const trackingCode = payload.data?.external_reference;
  const supabase = getSupabaseAdmin();

  if (supabase && trackingCode) {
    if (payload.event === "order.delivered") {
      await supabase
        .from("orders")
        .update({
          status: "delivered",
          estimated_delivery: "Delivered",
          updated_at: new Date().toISOString(),
        })
        .eq("tracking_code", trackingCode);
    } else if (payload.event === "order.failed") {
      await supabase
        .from("orders")
        .update({
          status: "failed",
          estimated_delivery:
            payload.data?.failure_reason ?? "Delivery failed",
          updated_at: new Date().toISOString(),
        })
        .eq("tracking_code", trackingCode);
    }
  }

  return NextResponse.json({ received: true });
}