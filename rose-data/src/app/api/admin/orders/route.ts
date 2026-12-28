import { NextResponse } from "next/server";
import {
  INITIAL_ORDERS,
  type NetworkId,
  type OrderRecord,
  type OrderStep,
} from "@/data/bundles";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { dispatchBundleOrder } from "@/lib/fulfillment";
import { getSupabaseAdmin } from "@/lib/supabase";

const VALID_STATUSES = [
  "placed",
  "confirmed",
  "dispatched",
  "delivered",
  "failed",
] as const;

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select(
        "tracking_code, network, bundle_id, bundle_volume, price_ghs, recipient_phone, recipient_name, gift_note, payment_method, status, estimated_delivery, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(100);

    if (!error && data) {
      const orders = data.map((row) => ({
        trackingCode: row.tracking_code as string,
        network: row.network as NetworkId,
        bundleId: row.bundle_id as string,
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
      return NextResponse.json({ orders, source: "database" });
    }
  }

  return NextResponse.json({
    orders: Object.values(INITIAL_ORDERS),
    source: "preview",
  });
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: { trackingCode?: string; status?: string };
  try {
    body = (await request.json()) as { trackingCode?: string; status?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const trackingCode = body.trackingCode?.trim().toUpperCase();
  const status = body.status as (typeof VALID_STATUSES)[number];

  if (!trackingCode || !VALID_STATUSES.includes(status)) {
    return NextResponse.json(
      { error: "Valid trackingCode and status are required." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase
      .from("orders")
      .update({
        status,
        estimated_delivery:
          status === "delivered"
            ? "Delivered"
            : status === "dispatched"
              ? "Dispatched to network"
              : status === "failed"
                ? "Delivery failed"
                : "Updated by admin",
        updated_at: new Date().toISOString(),
      })
      .eq("tracking_code", trackingCode);

    if (error) {
      return NextResponse.json(
        { error: "Failed to update order status." },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ ok: true, trackingCode, status });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: { trackingCode?: string };
  try {
    body = (await request.json()) as { trackingCode?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const trackingCode = body.trackingCode?.trim().toUpperCase();
  if (!trackingCode) {
    return NextResponse.json(
      { error: "trackingCode is required." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "Database not configured for live retry." },
      { status: 400 }
    );
  }

  const { data: order } = await supabase
    .from("orders")
    .select(
      "tracking_code, network, bundle_id, bundle_volume, recipient_phone, recipient_name"
    )
    .eq("tracking_code", trackingCode)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const dispatch = await dispatchBundleOrder({
    trackingCode: order.tracking_code as string,
    network: order.network as NetworkId,
    bundleId: order.bundle_id as string,
    volume: order.bundle_volume as string,
    recipientPhone: order.recipient_phone as string,
    customerName: (order.recipient_name as string) ?? undefined,
  });

  return NextResponse.json({
    ok: dispatch.dispatched,
    status: dispatch.dispatched ? "dispatched" : "failed",
    error: dispatch.error,
  });
}