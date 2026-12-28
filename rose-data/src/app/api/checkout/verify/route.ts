import { NextResponse } from "next/server";
import type { NetworkId, OrderRecord, OrderStep } from "@/data/bundles";
import { dispatchBundleOrder } from "@/lib/fulfillment";
import { getSupabaseAdmin } from "@/lib/supabase";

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

  const secret = process.env.PAYSTACK_SECRET_KEY;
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

        if (existing.status === "placed") {
          await supabase
            .from("orders")
            .update({
              status: "confirmed",
              payment_reference: json.data.reference ?? reference,
              estimated_delivery: "Payment confirmed via Paystack",
              updated_at: new Date().toISOString(),
            })
            .eq("tracking_code", trackingCode);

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