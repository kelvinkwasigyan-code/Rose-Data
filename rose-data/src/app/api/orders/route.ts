import { NextResponse } from "next/server";
import { INITIAL_ORDERS, type OrderRecord, type OrderStep } from "@/data/bundles";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim().toUpperCase();
  const supabase = getSupabaseAdmin();

  if (code) {
    if (supabase) {
      const { data, error } = await supabase
        .from("orders")
        .select(
          "tracking_code, network, bundle_volume, price_ghs, recipient_phone, recipient_name, gift_note, payment_method, status, estimated_delivery, created_at"
        )
        .eq("tracking_code", code)
        .maybeSingle();

      if (!error && data) {
        const record: OrderRecord = {
          trackingCode: data.tracking_code as string,
          network: data.network as OrderRecord["network"],
          bundleVolume: data.bundle_volume as string,
          priceGhs: Number(data.price_ghs),
          phoneNumber: data.recipient_phone as string,
          paymentMethod: data.payment_method as OrderRecord["paymentMethod"],
          status: data.status as OrderStep,
          createdAt: new Date(data.created_at as string).toLocaleString(),
          estimatedDelivery: data.estimated_delivery as string,
          ...(data.recipient_name
            ? { recipientName: data.recipient_name as string }
            : {}),
          ...(data.gift_note ? { giftNote: data.gift_note as string } : {}),
        };
        return NextResponse.json({ order: record });
      }
    }

    const fallback = INITIAL_ORDERS[code] ?? null;
    if (!fallback) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    return NextResponse.json({ order: fallback });
  }

  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select(
        "tracking_code, network, bundle_volume, price_ghs, recipient_phone, recipient_name, gift_note, payment_method, status, estimated_delivery, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(25);

    if (!error && data) {
      const orders: OrderRecord[] = data.map((row) => ({
        trackingCode: row.tracking_code as string,
        network: row.network as OrderRecord["network"],
        bundleVolume: row.bundle_volume as string,
        priceGhs: Number(row.price_ghs),
        phoneNumber: row.recipient_phone as string,
        paymentMethod: row.payment_method as OrderRecord["paymentMethod"],
        status: row.status as OrderStep,
        createdAt: new Date(row.created_at as string).toLocaleString(),
        estimatedDelivery: row.estimated_delivery as string,
        ...(row.recipient_name
          ? { recipientName: row.recipient_name as string }
          : {}),
        ...(row.gift_note ? { giftNote: row.gift_note as string } : {}),
      }));
      return NextResponse.json({ orders });
    }
  }

  return NextResponse.json({ orders: Object.values(INITIAL_ORDERS) });
}