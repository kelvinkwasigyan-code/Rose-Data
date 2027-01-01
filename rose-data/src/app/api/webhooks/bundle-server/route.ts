import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import {
  getAdminOrdersList,
  recordWebhookLog,
  updateAdminOrderRecord,
} from "@/lib/admin-store";
import { sendResendAlert } from "@/lib/resend";
import { sendTelegramAlert } from "@/lib/telegram";
import { sendWebPushToRole } from "@/lib/web-push";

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

  const trackingCode = payload.data?.external_reference?.trim().toUpperCase();
  const providerRef = payload.data?.reference;
  const event = (payload.event ?? "").toLowerCase();
  const rawStatus = (payload.data?.status ?? "").toLowerCase();

  if (trackingCode) {
    let nextStatus: "processing" | "delivered" | "failed" | "refunded" | null =
      null;
    let deliveryText = "";

    const { orders } = await getAdminOrdersList();
    const orderInfo = orders.find((o) => o.trackingCode === trackingCode);
    const recipientInfo = orderInfo
      ? `${orderInfo.phoneNumber} (${orderInfo.network} ${orderInfo.bundleVolume})`
      : "Unknown recipient";

    if (event === "order.delivered" || rawStatus === "delivered") {
      nextStatus = "delivered";
      deliveryText = "Delivered";
      await Promise.allSettled([
        sendWebPushToRole("customer", {
          title: `Order ${trackingCode} Delivered`,
          body: "Your data bundle has been delivered to your SIM.",
          url: "/#tracker",
          tag: `order-${trackingCode}`,
        }),
      ]);
    } else if (event === "order.refunded" || rawStatus === "refunded") {
      nextStatus = "refunded";
      const reason =
        payload.data?.failure_reason?.trim() ||
        "Order failed on Bundle Server and was refunded to your Stock Wallet";
      deliveryText = reason;
      const refundLines = [
        `Code: ${trackingCode}`,
        `Recipient: ${recipientInfo}`,
        `Provider Ref: ${providerRef ?? "N/A"}`,
        `Reason: ${reason}`,
        `Stock Wallet: Refunded`,
      ];
      await Promise.allSettled([
        sendTelegramAlert("failed", "Order Refunded to Stock Wallet", refundLines),
        sendResendAlert("failed", "Order Refunded to Stock Wallet", refundLines),
        sendWebPushToRole("admin", {
          title: `Order ${trackingCode} Refunded`,
          body: `${recipientInfo} — ${reason}`,
          url: "/orders",
          tag: `order-${trackingCode}`,
          icon: "/rose-admin-logo.jpg",
        }),
        sendWebPushToRole("customer", {
          title: `Order ${trackingCode} On Hold`,
          body: "Your delivery is under review by support.",
          url: "/#tracker",
          tag: `order-${trackingCode}`,
        }),
      ]);
    } else if (event === "order.failed" || rawStatus === "failed") {
      nextStatus = "failed";
      deliveryText = payload.data?.failure_reason?.trim() || "Delivery failed";
      const failLines = [
        `Code: ${trackingCode}`,
        `Recipient: ${recipientInfo}`,
        `Provider Ref: ${providerRef ?? "N/A"}`,
        `Reason: ${deliveryText}`,
      ];
      await Promise.allSettled([
        sendTelegramAlert("failed", "Bundle Server Delivery Failed", failLines),
        sendResendAlert("failed", "Bundle Server Delivery Failed", failLines),
        sendWebPushToRole("admin", {
          title: `Order ${trackingCode} Failed`,
          body: `${recipientInfo} — ${deliveryText}`,
          url: "/orders",
          tag: `order-${trackingCode}`,
          icon: "/rose-admin-logo.jpg",
        }),
        sendWebPushToRole("customer", {
          title: `Order ${trackingCode} Delayed`,
          body: "We are reviewing your delivery and will update you shortly.",
          url: "/#tracker",
          tag: `order-${trackingCode}`,
        }),
      ]);
    } else if (event === "order.processing" || rawStatus === "processing") {
      nextStatus = "processing";
      deliveryText = "Processing on carrier network";
    }

    if (nextStatus) {
      await Promise.allSettled([
        recordWebhookLog({
          source: "bundle-server",
          event: event || `order.${nextStatus}`,
          reference: providerRef ?? trackingCode,
          trackingCode,
          status: nextStatus,
          outcome: deliveryText,
          payloadSummary: `${recipientInfo} -> ${nextStatus}`,
        }),
        updateAdminOrderRecord(trackingCode, {
          status: nextStatus,
          providerReference: providerRef,
          estimatedDelivery: deliveryText,
          ...(nextStatus === "failed" || nextStatus === "refunded"
            ? { adminNote: deliveryText }
            : {}),
        }),
      ]);
    }
  }

  return NextResponse.json({ received: true });
}