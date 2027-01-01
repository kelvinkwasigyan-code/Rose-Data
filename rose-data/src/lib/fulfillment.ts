import type { NetworkId } from "@/data/bundles";
import { updateAdminOrderRecord } from "./admin-store";
import {
  dispatchBundleServerOrder,
  getStockWalletBalance,
  isBundleServerConfigured,
} from "./bundle-server";
import { isPaystackTestMode } from "./paystack";
import { sendResendAlert } from "./resend";
import { getSupabaseAdmin } from "./supabase";
import { sendTelegramAlert } from "./telegram";

export interface DispatchPayload {
  trackingCode: string;
  network: NetworkId;
  bundleId: string;
  volume: string;
  recipientPhone: string;
  customerName?: string;
}

export async function dispatchBundleOrder(
  payload: DispatchPayload
): Promise<{ dispatched: boolean; providerRef?: string; error?: string }> {
  const supabase = getSupabaseAdmin();

  // Never charge the live Bundle Server Stock Wallet during Paystack Test Mode
  if (isPaystackTestMode()) {
    const testRef = `TEST-${payload.trackingCode}`;
    await updateAdminOrderRecord(payload.trackingCode, {
      status: "delivered",
      providerReference: testRef,
    });
    if (supabase) {
      await supabase
        .from("orders")
        .update({
          status: "delivered",
          provider_reference: testRef,
          estimated_delivery: "Test order simulated (stock wallet not charged)",
          updated_at: new Date().toISOString(),
        })
        .eq("tracking_code", payload.trackingCode);
    }
    return { dispatched: true, providerRef: testRef };
  }

  if (!isBundleServerConfigured()) {
    await updateAdminOrderRecord(payload.trackingCode, {
      status: "processing",
    });
    if (supabase) {
      await supabase
        .from("orders")
        .update({
          status: "processing",
          estimated_delivery: "Sent to Bundle Server gateway",
          updated_at: new Date().toISOString(),
        })
        .eq("tracking_code", payload.trackingCode);
    }
    return { dispatched: true };
  }

  const result = await dispatchBundleServerOrder({
    network: payload.network,
    bundleId: payload.bundleId,
    recipientPhone: payload.recipientPhone,
    reference: payload.trackingCode,
    customerName: payload.customerName,
  });

  await updateAdminOrderRecord(payload.trackingCode, {
    status: result.accepted ? "processing" : "failed",
    ...(result.providerReference
      ? { providerReference: result.providerReference }
      : {}),
  });

  if (supabase) {
    await supabase
      .from("orders")
      .update({
        status: result.accepted ? "processing" : "failed",
        ...(result.providerReference
          ? { provider_reference: result.providerReference }
          : {}),
        estimated_delivery: result.accepted
          ? "Dispatched via Bundle Server"
          : result.error ?? "Dispatch failed",
        updated_at: new Date().toISOString(),
      })
      .eq("tracking_code", payload.trackingCode);
  }

  if (!result.accepted) {
    const alertLines = [
      `Code: ${payload.trackingCode}`,
      `Network: ${payload.network} ${payload.volume}`,
      `Recipient: ${payload.recipientPhone}`,
      `Reason: ${result.error ?? "Bundle Server rejected order"}`,
    ];
    await Promise.allSettled([
      sendTelegramAlert("failed", "Fulfillment Failed", alertLines),
      sendResendAlert("failed", "Fulfillment Failed", alertLines),
    ]);
  } else {
    const wallet = await getStockWalletBalance().catch(() => null);
    if (wallet?.ok && wallet.data && wallet.data.stock_balance_ghs <= 150) {
      const level =
        wallet.data.stock_balance_ghs <= 50 ? "CRITICAL" : "WARNING";
      const stockLines = [
        `Balance: GHS ${wallet.data.stock_balance_ghs.toFixed(2)}`,
        `Business: ${wallet.data.business_name}`,
      ];
      await Promise.allSettled([
        sendTelegramAlert(
          "low_stock",
          `Low Stock Wallet (${level})`,
          stockLines
        ),
        sendResendAlert(
          "low_stock",
          `Low Stock Wallet (${level})`,
          stockLines
        ),
      ]);
    }
  }

  return {
    dispatched: result.accepted,
    providerRef: result.providerReference,
    error: result.error,
  };
}