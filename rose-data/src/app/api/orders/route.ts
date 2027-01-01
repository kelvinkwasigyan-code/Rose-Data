import { NextResponse } from "next/server";
import type { OrderRecord, OrderStep } from "@/data/bundles";
import { getAdminOrdersList, updateAdminOrderRecord } from "@/lib/admin-store";
import {
  checkBundleServerOrderStatus,
  isBundleServerConfigured,
} from "@/lib/bundle-server";
import { getSupabaseAdmin } from "@/lib/supabase";

function toOrderStep(rawStatus: string): OrderStep {
  if (rawStatus === "delivered") return "delivered";
  if (rawStatus === "failed" || rawStatus === "refunded") return "on_hold";
  if (rawStatus === "processing" || rawStatus === "dispatched") {
    return "dispatched";
  }
  if (rawStatus === "paid" || rawStatus === "confirmed") return "confirmed";
  return "placed";
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim().toUpperCase();
  const supabase = getSupabaseAdmin();

  if (code) {
    let record: OrderRecord | null = null;
    let providerRef: string | undefined;
    let rawStatus = "";

    if (supabase) {
      const { data, error } = await supabase
        .from("orders")
        .select(
          "tracking_code, network, bundle_volume, price_ghs, recipient_phone, recipient_name, gift_note, payment_method, provider_reference, status, estimated_delivery, created_at"
        )
        .eq("tracking_code", code)
        .maybeSingle();

      if (!error && data) {
        rawStatus = String(data.status ?? "pending");
        providerRef = (data.provider_reference as string) ?? undefined;
        record = {
          trackingCode: data.tracking_code as string,
          network: data.network as OrderRecord["network"],
          bundleVolume: data.bundle_volume as string,
          priceGhs: Number(data.price_ghs),
          phoneNumber: data.recipient_phone as string,
          paymentMethod: data.payment_method as OrderRecord["paymentMethod"],
          status: toOrderStep(rawStatus),
          createdAt: new Date(data.created_at as string).toLocaleString(),
          estimatedDelivery: data.estimated_delivery as string,
          ...(data.recipient_name
            ? { recipientName: data.recipient_name as string }
            : {}),
          ...(data.gift_note ? { giftNote: data.gift_note as string } : {}),
        };
      }
    }

    if (!record) {
      const { orders } = await getAdminOrdersList();
      const memMatch = orders.find((o) => o.trackingCode === code);
      if (memMatch) {
        rawStatus = memMatch.status;
        providerRef = memMatch.providerReference;
        record = {
          trackingCode: memMatch.trackingCode,
          network: memMatch.network,
          bundleVolume: memMatch.bundleVolume,
          priceGhs: memMatch.priceGhs,
          phoneNumber: memMatch.phoneNumber,
          paymentMethod: memMatch.paymentMethod,
          status: toOrderStep(memMatch.status),
          createdAt: new Date(memMatch.createdAt).toLocaleString(),
          estimatedDelivery:
            memMatch.status === "delivered"
              ? "Delivered"
              : memMatch.status === "failed"
                ? memMatch.adminNote || "Delivery delayed — retrying"
                : "Arriving in ~45 seconds",
          ...(memMatch.recipientName
            ? { recipientName: memMatch.recipientName }
            : {}),
          ...(memMatch.giftNote ? { giftNote: memMatch.giftNote } : {}),
        };
      }
    }

    // Live-sync with Bundle Server when order is not yet delivered
    if (
      record &&
      isBundleServerConfigured() &&
      rawStatus !== "delivered" &&
      rawStatus !== "refunded"
    ) {
      const bs = await checkBundleServerOrderStatus(providerRef || code);
      if (bs.ok && bs.status) {
        const syncedStep = toOrderStep(bs.status);
        record = {
          ...record,
          status: syncedStep,
          estimatedDelivery:
            bs.status === "delivered"
              ? "Delivered to SIM"
              : bs.status === "failed"
                ? bs.failureReason || "Delivery failed — admin notified"
                : "Processing on carrier network",
        };
        await updateAdminOrderRecord(code, {
          status:
            bs.status === "delivered"
              ? "delivered"
              : bs.status === "failed"
                ? "failed"
                : "processing",
          providerReference: bs.providerReference ?? providerRef,
        });
      }
    }

    if (record) {
      return NextResponse.json(
        { order: record },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    return NextResponse.json(
      { error: "Order not found." },
      { status: 404, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  if (supabase) {
    let rows: Record<string, unknown>[] | null = null;
    const { data, error } = await supabase
      .from("orders")
      .select(
        "tracking_code, network, bundle_volume, price_ghs, recipient_phone, recipient_name, gift_note, payment_method, status, estimated_delivery, created_at"
      )
      .in("status", [
        "paid",
        "confirmed",
        "processing",
        "dispatched",
        "delivered",
        "failed",
      ])
      .order("created_at", { ascending: false })
      .limit(25);

    if (!error && data) {
      rows = data as Record<string, unknown>[];
    } else if (error) {
      const { data: baseData, error: baseError } = await supabase
        .from("orders")
        .select(
          "tracking_code, network, bundle_volume, price_ghs, recipient_phone, payment_method, status, created_at"
        )
        .in("status", [
          "paid",
          "confirmed",
          "processing",
          "dispatched",
          "delivered",
          "failed",
        ])
        .order("created_at", { ascending: false })
        .limit(25);
      if (!baseError && baseData) {
        rows = baseData as Record<string, unknown>[];
      }
    }

    if (rows && rows.length > 0) {
      const orders: OrderRecord[] = rows.map((row) => ({
        trackingCode: row.tracking_code as string,
        network: row.network as OrderRecord["network"],
        bundleVolume: row.bundle_volume as string,
        priceGhs: Number(row.price_ghs),
        phoneNumber: row.recipient_phone as string,
        paymentMethod: row.payment_method as OrderRecord["paymentMethod"],
        status: toOrderStep(String(row.status ?? "pending")),
        createdAt: new Date(row.created_at as string).toLocaleString(),
        estimatedDelivery:
          (row.estimated_delivery as string) ?? "Order recorded",
        ...(row.recipient_name
          ? { recipientName: row.recipient_name as string }
          : {}),
        ...(row.gift_note ? { giftNote: row.gift_note as string } : {}),
      }));
      return NextResponse.json(
        { orders },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }
  }

  const { orders: adminOrders, fromDatabase } = await getAdminOrdersList();
  const realOrders = (
    fromDatabase
      ? adminOrders
      : adminOrders.filter(
          (o) => !["RD-1049", "RD-2084", "RD-2103", "RD-2118"].includes(o.trackingCode)
        )
  ).filter(
    (o) =>
      o.status === "paid" ||
      o.status === "processing" ||
      o.status === "delivered" ||
      o.status === "failed"
  );

  return NextResponse.json(
    {
      orders: realOrders.slice(0, 25).map((o) => ({
        trackingCode: o.trackingCode,
        network: o.network,
        bundleVolume: o.bundleVolume,
        priceGhs: o.priceGhs,
        phoneNumber: o.phoneNumber,
        paymentMethod: o.paymentMethod,
        status: toOrderStep(o.status),
        createdAt: new Date(o.createdAt).toLocaleString(),
        estimatedDelivery:
          o.status === "delivered"
            ? "Delivered"
            : o.status === "failed" || o.status === "refunded"
              ? "On Hold — Awaiting verification"
              : "Processing on carrier network",
      })),
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}