import { NextResponse } from "next/server";
import type { NetworkId, OrderRecord, OrderStep } from "@/data/bundles";
import { recordWebhookLog } from "@/lib/admin-store";
import { dispatchBundleOrder } from "@/lib/fulfillment";
import { getPaystackSecretKey } from "@/lib/paystack";
import { sendResendAlert } from "@/lib/resend";
import { getSupabaseAdmin } from "@/lib/supabase";
import { sendTelegramAlert } from "@/lib/telegram";
import { sendWebPushToRole } from "@/lib/web-push";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const reference = searchParams.get("reference")?.trim();
  const trackingParam = searchParams.get("tracking")?.trim().toUpperCase();

  if (!reference && !trackingParam) {
    return NextResponse.json(
      { error: "reference or tracking is required." },
      { status: 400 }
    );
  }

  const secret = getPaystackSecretKey();
  if (!secret || !reference) {
    return NextResponse.json({
      verified: false,
      mode: "preview",
    });
  }

  try {
    const paystackRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: {
          Authorization: `Bearer ${secret}`,
        },
        cache: "no-store",
      }
    );

    const json = (await paystackRes.json()) as {
      status?: boolean;
      data?: {
        status?: string;
        reference?: string;
        metadata?: {
          tracking_code?: string;
          network?: NetworkId;
          bundle_id?: string;
          recipient_phone?: string;
          recipient_name?: string;
        };
      };
    };

    if (!paystackRes.ok || !json.status || json.data?.status !== "success") {
      return NextResponse.json(
        { verified: false, status: json.data?.status ?? "failed" },
        { status: 402 }
      );
    }

    const trackingCode =
      json.data.metadata?.tracking_code ?? trackingParam ?? "";
    const supabase = getSupabaseAdmin();
    let orderRecord: OrderRecord | null = null;

    if (supabase && trackingCode) {
      const { data: existing } = await supabase
        .from("orders")
        .select(
          "tracking_code, network, bundle_id, bundle_volume, price_ghs, recipient_phone, recipient_name, gift_note, payment_method, status, estimated_delivery, created_at"
        )
        .eq("tracking_code", trackingCode)
        .maybeSingle();

      if (existing) {
        let finalStatus = existing.status as OrderStep;
        let finalDelivery = existing.estimated_delivery as string;

        if (existing.status === "placed" || existing.status === "pending") {
          const verifiedRef = json.data.reference ?? reference;
          await supabase
            .from("orders")
            .update({
              status: "paid",
              payment_reference: verifiedRef,
              estimated_delivery: "Payment confirmed via Paystack",
              updated_at: new Date().toISOString(),
            })
            .eq("tracking_code", trackingCode);

          void recordWebhookLog({
            source: "paystack",
            event: "transaction.verify",
            reference: verifiedRef,
            trackingCode,
            status: "verified",
            outcome: "Payment verified on callback & dispatched",
            payloadSummary: `${existing.network as string} • ${existing.recipient_phone as string}`,
          });

          const paidLines = [
            `Code: ${trackingCode}`,
            `Network: ${existing.network as string}`,
            `Bundle: ${existing.bundle_volume as string}`,
            `Recipient: ${existing.recipient_phone as string}`,
            `Paystack Ref: ${verifiedRef}`,
          ];
          void sendTelegramAlert("new_paid", "New Paid Order", paidLines);
          void sendResendAlert("new_paid", "New Paid Order", paidLines);
          void sendWebPushToRole("admin", {
            title: `New Paid Order: ${trackingCode}`,
            body: `${existing.network as string} ${existing.bundle_volume as string} for ${existing.recipient_phone as string}`,
            url: "/orders",
            tag: `order-${trackingCode}`,
            icon: "/rose-admin-logo.jpg",
          });
          void sendWebPushToRole("customer", {
            title: `Order ${trackingCode} Confirmed`,
            body: `Your ${existing.network as string} ${existing.bundle_volume as string} bundle is being dispatched now.`,
            url: "/#tracker",
            tag: `order-${trackingCode}`,
          });

          const dispatch = await dispatchBundleOrder({
            trackingCode,
            network: existing.network as NetworkId,
            bundleId: existing.bundle_id as string,
            volume: existing.bundle_volume as string,
            recipientPhone: existing.recipient_phone as string,
            customerName: (existing.recipient_name as string) ?? undefined,
          });

          if (dispatch.dispatched) {
            finalStatus = "dispatched";
            finalDelivery = "Dispatched via Bundle Server";
          } else {
            finalStatus = "confirmed";
            finalDelivery = "Payment confirmed via Paystack";
          }
        }

        orderRecord = {
          trackingCode: existing.tracking_code as string,
          network: existing.network as NetworkId,
          bundleVolume: existing.bundle_volume as string,
          priceGhs: Number(existing.price_ghs),
          phoneNumber: existing.recipient_phone as string,
          paymentMethod: existing.payment_method as OrderRecord["paymentMethod"],
          status: finalStatus,
          createdAt: new Date(existing.created_at as string).toLocaleString(),
          estimatedDelivery: finalDelivery,
          ...(existing.recipient_name
            ? { recipientName: existing.recipient_name as string }
            : {}),
          ...(existing.gift_note
            ? { giftNote: existing.gift_note as string }
            : {}),
        };
      }
    }

    return NextResponse.json({
      verified: true,
      tracking_code: trackingCode,
      reference: json.data.reference ?? reference,
      order: orderRecord,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to verify Paystack transaction." },
      { status: 502 }
    );
  }
}