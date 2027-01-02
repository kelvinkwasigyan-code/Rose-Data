import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { NetworkId } from "@/data/bundles";
import {
  recordWebhookLog,
  saveStorefrontOrderSafe,
  updateAdminOrderRecord,
} from "@/lib/admin-store";
import { dispatchBundleOrder } from "@/lib/fulfillment";
import { getPaystackSecretKey } from "@/lib/paystack";
import { sendResendAlert } from "@/lib/resend";
import { getSupabaseAdmin } from "@/lib/supabase";
import { sendTelegramAlert } from "@/lib/telegram";
import { sendWebPushToRole } from "@/lib/web-push";

interface PaystackWebhookPayload {
  event?: string;
  data?: {
    reference?: string;
    status?: string;
    metadata?: {
      tracking_code?: string;
      network?: NetworkId;
      bundle_id?: string;
      recipient_phone?: string;
      recipient_name?: string;
    };
  };
}

export async function POST(request: Request) {
  const secret = getPaystackSecretKey();
  if (!secret) {
    return NextResponse.json(
      { error: "PAYSTACK_SECRET_KEY is not configured." },
      { status: 500 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature") ?? "";
  const expectedHash = createHmac("sha512", secret)
    .update(rawBody)
    .digest("hex");

  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedHash, "utf8");

  if (
    sigBuf.length !== expectedBuf.length ||
    !timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let payload: PaystackWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as PaystackWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (payload.event === "charge.success") {
    const trackingCode = payload.data?.metadata?.tracking_code;
    const reference = payload.data?.reference;
    const supabase = getSupabaseAdmin();

    let alreadyProcessed = false;
    if (trackingCode) {
      let existing: { status?: string } | null = null;
      if (supabase) {
        const res = await supabase
          .from("orders")
          .select("status")
          .eq("tracking_code", trackingCode)
          .maybeSingle();
        existing = res.data;
      }

      if (
        existing &&
        existing.status !== "placed" &&
        existing.status !== "pending"
      ) {
        alreadyProcessed = true;
      } else if (existing) {
        let claimed = true;
        if (supabase) {
          let { data: claimedRows, error: claimErr } = await supabase
            .from("orders")
            .update({ status: "paid" })
            .eq("tracking_code", trackingCode)
            .in("status", ["placed", "pending"])
            .select("tracking_code");
          if (
            claimErr &&
            (claimErr.code === "23514" ||
              claimErr.message.includes("orders_status_check"))
          ) {
            const legacyClaim = await supabase
              .from("orders")
              .update({ status: "confirmed" })
              .eq("tracking_code", trackingCode)
              .in("status", ["placed", "pending"])
              .select("tracking_code");
            claimedRows = legacyClaim.data;
            claimErr = legacyClaim.error;
          }
          if (!claimErr && Array.isArray(claimedRows) && claimedRows.length === 0) {
            claimed = false;
            alreadyProcessed = true;
          }
        }
        if (claimed) {
          await updateAdminOrderRecord(trackingCode, {
            status: "paid",
            paymentReference: reference ?? undefined,
            estimatedDelivery: "Payment verified — dispatching via Bundle Server",
          });
        }
      } else if (payload.data?.metadata?.recipient_phone && payload.data?.metadata?.bundle_id) {
        const bundleId = payload.data.metadata.bundle_id;
        const volMatch = bundleId.match(/(\d+(?:\.\d+)?\s*(?:GB|MB))/i);
        await saveStorefrontOrderSafe({
          trackingCode,
          network: payload.data.metadata.network ?? "MTN",
          bundleId,
          bundleVolume: volMatch ? volMatch[1].toUpperCase() : "Data",
          priceGhs: 1,
          recipientPhone: payload.data.metadata.recipient_phone,
          recipientName: payload.data.metadata.recipient_name,
          paymentMethod: "Paystack",
          paymentReference: reference ?? trackingCode,
          status: "paid",
          estimatedDelivery: "Payment verified — dispatching via Bundle Server",
        });
      }
    }

    if (trackingCode && !alreadyProcessed) {
      const paidLines = [
        `Code: ${trackingCode}`,
        `Network: ${payload.data?.metadata?.network ?? "Unknown"}`,
        `Recipient: ${payload.data?.metadata?.recipient_phone ?? "Unknown"}`,
        `Paystack Ref: ${reference ?? "N/A"}`,
      ];
      await Promise.allSettled([
        recordWebhookLog({
          source: "paystack",
          event: "charge.success",
          reference: reference ?? trackingCode,
          trackingCode,
          status: "verified",
          outcome: "Marked paid & dispatched to Bundle Server",
          payloadSummary: `${payload.data?.metadata?.network ?? ""} • ${payload.data?.metadata?.recipient_phone ?? ""}`,
        }),
        sendTelegramAlert("new_paid", "New Paid Order", paidLines),
        sendResendAlert("new_paid", "New Paid Order", paidLines),
        sendWebPushToRole("admin", {
          title: `New Paid Order: ${trackingCode}`,
          body: `${payload.data?.metadata?.network ?? "Data"} bundle for ${payload.data?.metadata?.recipient_phone ?? "customer"}`,
          url: "/orders",
          tag: `order-${trackingCode}`,
          icon: "/rose-admin-logo.jpg",
        }),
        sendWebPushToRole("customer", {
          title: `Order ${trackingCode} Confirmed`,
          body: `Your ${payload.data?.metadata?.network ?? ""} bundle is being dispatched now.`,
          url: "/#tracker",
          tag: `order-${trackingCode}`,
        }),
      ]);
    }

    if (
      !alreadyProcessed &&
      trackingCode &&
      payload.data?.metadata?.network &&
      payload.data?.metadata?.bundle_id &&
      payload.data?.metadata?.recipient_phone
    ) {
      await dispatchBundleOrder({
        trackingCode,
        network: payload.data.metadata.network,
        bundleId: payload.data.metadata.bundle_id,
        volume: "",
        recipientPhone: payload.data.metadata.recipient_phone,
        customerName: payload.data.metadata.recipient_name,
      });
    }
  }

  return NextResponse.json({ received: true });
}