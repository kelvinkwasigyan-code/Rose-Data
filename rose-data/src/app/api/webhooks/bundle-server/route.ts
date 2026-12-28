import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { recordWebhookLog } from "@/lib/admin-store";
import { sendResendAlert } from "@/lib/resend";
import { getSupabaseAdmin } from "@/lib/supabase";
import { sendTelegramAlert } from "@/lib/telegram";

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
  const secret =
    process.env.BUNDLE_SERVER_WEBHOOK_SECRET ||
    process.env.BUNDLESERVER_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "BUNDLE_SERVER_WEBHOOK_SECRET is not configured." },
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
  const providerRef = payload.data?.reference;
  const event = payload.event ?? "";
  const rawStatus = payload.data?.status ?? "";
  const supabase = getSupabaseAdmin();

  if (supabase && trackingCode) {
    let nextStatus: "processing" | "delivered" | "failed" | null = null;
    let deliveryText = "";

    if (event === "order.delivered" || rawStatus === "delivered") {
      nextStatus = "delivered";
      deliveryText = "Delivered";
    } else if (event === "order.failed" || rawStatus === "failed") {
      nextStatus = "failed";
      deliveryText = payload.data?.failure_reason ?? "Delivery failed";
      const failLines = [
        `Code: ${trackingCode}`,
        `Provider Ref: ${providerRef ?? "N/A"}`,
        `Reason: ${deliveryText}`,
      ];
      void sendTelegramAlert("failed", "Bundle Server Delivery Failed", failLines);
      void sendResendAlert("failed", "Bundle Server Delivery Failed", failLines);
    } else if (event === "order.processing" || rawStatus === "processing") {
      nextStatus = "processing";
      deliveryText = "Processing on carrier network";
    }

    if (nextStatus) {
      void recordWebhookLog({
        source: "bundle-server",
        event: event || `order.${nextStatus}`,
        reference: providerRef ?? trackingCode,
        trackingCode,
        status: nextStatus,
        outcome: deliveryText,
        payloadSummary: `Tracking ${trackingCode} -> ${nextStatus}`,
      });
      await supabase
        .from("orders")
        .update({
          status: nextStatus,
          ...(providerRef ? { provider_reference: providerRef } : {}),
          estimated_delivery: deliveryText,
          updated_at: new Date().toISOString(),
        })
        .eq("tracking_code", trackingCode);
    }
  }

  return NextResponse.json({ received: true });
}