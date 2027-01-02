import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  createManualOrderRecord,
  getAdminBundles,
  getStoreSettings,
  recordAuditLog,
} from "@/lib/admin-store";
import { ADMIN_NUMBER, type AdminOrder } from "@/lib/admin-types";
import { dispatchBundleOrder } from "@/lib/fulfillment";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const settings = await getStoreSettings();
  if (settings.dispatchLocked) {
    return NextResponse.json(
      { error: `Dispatch is currently locked: ${settings.dispatchLockReason}` },
      { status: 423 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    bundleId?: string;
    phoneNumber?: string;
    recipientName?: string;
    adminNote?: string;
  };

  const rawDigits = (body.phoneNumber ?? "").replace(/\D/g, "");
  const phone =
    rawDigits.length === 12 && rawDigits.startsWith("233")
      ? `0${rawDigits.slice(3)}`
      : rawDigits;
  if (!/^0\d{9}$/.test(phone)) {
    return NextResponse.json(
      { error: "Enter a valid 10-digit Ghana phone number starting with 0." },
      { status: 400 }
    );
  }

  const bundles = await getAdminBundles();
  const bundle = bundles.find((b) => b.id === body.bundleId);
  if (!bundle) {
    return NextResponse.json(
      { error: "Selected bundle not found." },
      { status: 404 }
    );
  }

  const isAdminNumber = phone === ADMIN_NUMBER;
  const trackingCode = `RD-${Math.floor(1000 + Math.random() * 9000)}`;
  const dispatch = await dispatchBundleOrder({
    trackingCode,
    network: bundle.network,
    bundleId: bundle.id,
    volume: bundle.volume,
    recipientPhone: phone,
    customerName:
      body.recipientName?.trim() ||
      (isAdminNumber ? "Admin Number" : undefined),
  });

  const order: AdminOrder = {
    trackingCode,
    network: bundle.network,
    bundleId: bundle.id,
    bundleVolume: bundle.volume,
    wholesaleCostGhs: bundle.wholesaleCostGhs,
    priceGhs: bundle.priceGhs,
    phoneNumber: phone,
    recipientName:
      body.recipientName?.trim() ||
      (isAdminNumber ? "Admin Number" : undefined),
    paymentMethod: "MoMo",
    paystackReference: `MANUAL-${trackingCode}`,
    providerReference: dispatch.providerRef,
    supplier: "Bundle Server",
    status: dispatch.dispatched ? "processing" : "failed",
    adminNote:
      body.adminNote?.trim() ||
      (isAdminNumber
        ? "Admin Number (manual dispatch — no profit)"
        : "Manual admin dispatch"),
    createdAt: new Date().toISOString(),
  };

  await createManualOrderRecord(order);
  await recordAuditLog(
    session.actorEmail,
    "manual_dispatch",
    trackingCode,
    `Dispatched ${bundle.network} ${bundle.volume} to ${phone} -> ${order.status}`
  );

  return NextResponse.json({ ok: true, order });
}
