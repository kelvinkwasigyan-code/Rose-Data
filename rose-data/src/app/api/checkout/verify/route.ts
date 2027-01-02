import { NextResponse } from "next/server";
import type { NetworkId, OrderRecord, OrderStep } from "@/data/bundles";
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

function toOrderStep(rawStatus: string): OrderStep {
  if (rawStatus === "delivered") return "delivered";
  if (rawStatus === "failed" || rawStatus === "refunded") return "on_hold";
  if (rawStatus === "processing" || rawStatus === "dispatched") {
    return "dispatched";
  }
  return "confirmed";
}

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
        amount?: number;
        metadata?: {
          tracking_code?: string;
          network?: NetworkId;
          bundle_id?: string;
          recipient_phone?: string;
          recipient_name?: string;
          gift_note?: string;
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
      let existing: Record<string, unknown> | null = null;
      const { data: fullRow, error: fullErr } = await supabase
        .from("orders")
        .select(
          "tracking_code, network, bundle_id, bundle_volume, price_ghs, recipient_phone, recipient_name, gift_note, payment_method, status, estimated_delivery, created_at"
        )
        .eq("tracking_code", trackingCode)
        .maybeSingle();

      if (!fullErr && fullRow) {
        existing = fullRow as Record<string, unknown>;
      } else if (fullErr) {
        const { data: baseRow } = await supabase
          .from("orders")
          .select(
            "tracking_code, network, bundle_id, bundle_volume, price_ghs, recipient_phone, payment_method, status, created_at"
          )
          .eq("tracking_code", trackingCode)
          .maybeSingle();
        if (baseRow) {
          existing = baseRow as Record<string, unknown>;
        }
      }

      if (existing) {
        let finalStatus: OrderStep = toOrderStep(
          String(existing.status ?? "confirmed")
        );
        let finalDelivery =
          (existing.estimated_delivery as string) ?? "Payment confirmed";

        if (existing.status === "placed" || existing.status === "pending") {
          const verifiedRef = json.data.reference ?? reference;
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

          if (claimErr || (Array.isArray(claimedRows) && claimedRows.length > 0)) {
            await updateAdminOrderRecord(trackingCode, {
              status: "paid",
              paymentReference: verifiedRef,
              estimatedDelivery: "Payment confirmed via Paystack",
            });

          const paidLines = [
            `Code: ${trackingCode}`,
            `Network: ${existing.network as string}`,
            `Bundle: ${existing.bundle_volume as string}`,
            `Recipient: ${existing.recipient_phone as string}`,
            `Paystack Ref: ${verifiedRef}`,
          ];
          await Promise.allSettled([
            recordWebhookLog({
              source: "paystack",
              event: "transaction.verify",
              reference: verifiedRef,
              trackingCode,
              status: "verified",
              outcome: "Payment verified on callback & dispatched",
              payloadSummary: `${existing.network as string} • ${existing.recipient_phone as string}`,
            }),
            sendTelegramAlert("new_paid", "New Paid Order", paidLines),
            sendResendAlert("new_paid", "New Paid Order", paidLines),
            sendWebPushToRole("admin", {
              title: `New Paid Order: ${trackingCode}`,
              body: `${existing.network as string} ${existing.bundle_volume as string} for ${existing.recipient_phone as string}`,
              url: "/orders",
              tag: `order-${trackingCode}`,
              icon: "/rose-admin-logo.jpg",
            }),
            sendWebPushToRole("customer", {
              title: `Order ${trackingCode} Confirmed`,
              body: `Your ${existing.network as string} ${existing.bundle_volume as string} bundle is being dispatched now.`,
              url: "/#tracker",
              tag: `order-${trackingCode}`,
            }),
          ]);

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

    if (!orderRecord && trackingCode) {
      const meta = json.data.metadata;
      const net = meta?.network ?? "MTN";
      const phone = meta?.recipient_phone ?? "";
      const amountGhs = Number(((json.data.amount ?? 0) / 100).toFixed(2));
      const bundleId = meta?.bundle_id ?? "";
      const volumeMatch = bundleId.match(/(\d+(?:\.\d+)?\s*(?:GB|MB))/i);
      const bundleVolume = volumeMatch ? volumeMatch[1].toUpperCase() : "Data";
      const verifiedRef = json.data.reference ?? reference;

      if (phone && bundleId) {
        await saveStorefrontOrderSafe({
          trackingCode,
          network: net,
          bundleId,
          bundleVolume,
          priceGhs: amountGhs > 0 ? amountGhs : 1,
          recipientPhone: phone,
          recipientName: meta?.recipient_name,
          giftNote: meta?.gift_note,
          paymentMethod: "Paystack",
          paymentReference: verifiedRef,
          status: "paid",
          estimatedDelivery: "Payment confirmed via Paystack",
        });
      }

      let fallbackStatus: OrderStep = "confirmed";
      let fallbackDelivery = "Payment confirmed via Paystack";
      if (phone && bundleId) {
        const paidLines = [
          `Code: ${trackingCode}`,
          `Network: ${net}`,
          `Bundle: ${bundleVolume}`,
          `Recipient: ${phone}`,
          `Paystack Ref: ${verifiedRef}`,
        ];
        await Promise.allSettled([
          sendTelegramAlert("new_paid", "New Paid Order", paidLines),
          sendResendAlert("new_paid", "New Paid Order", paidLines),
          sendWebPushToRole("admin", {
            title: `New Paid Order: ${trackingCode}`,
            body: `${net} ${bundleVolume} for ${phone}`,
            url: "/orders",
            tag: `order-${trackingCode}`,
            icon: "/rose-admin-logo.jpg",
          }),
        ]);
        const dispatch = await dispatchBundleOrder({
          trackingCode,
          network: net,
          bundleId,
          volume: bundleVolume,
          recipientPhone: phone,
          customerName: meta?.recipient_name,
        });
        if (dispatch.dispatched) {
          fallbackStatus = "dispatched";
          fallbackDelivery = "Dispatched via Bundle Server";
        }
      }

      orderRecord = {
        trackingCode,
        network: net,
        bundleVolume,
        priceGhs: amountGhs,
        phoneNumber: phone,
        paymentMethod: "Paystack",
        status: fallbackStatus,
        createdAt: new Date().toLocaleString(),
        estimatedDelivery: fallbackDelivery,
        ...(meta?.recipient_name ? { recipientName: meta.recipient_name } : {}),
        ...(meta?.gift_note ? { giftNote: meta.gift_note } : {}),
      };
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