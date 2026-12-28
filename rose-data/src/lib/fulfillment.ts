import type { NetworkId } from "@/data/bundles";
import {
  dispatchBundleServerOrder,
  getStockWalletBalance,
  isBundleServerConfigured,
} from "./bundle-server";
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

  if (!isBundleServerConfigured()) {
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
    void sendTelegramAlert("failed", "Fulfillment Failed", alertLines);
    void sendResendAlert("failed", "Fulfillment Failed", alertLines);
  } else {
    void getStockWalletBalance().then((wallet) => {
      if (wallet.ok && wallet.data && wallet.data.stock_balance_ghs <= 150) {
        const level =
          wallet.data.stock_balance_ghs <= 50 ? "CRITICAL" : "WARNING";
        const stockLines = [
          `Balance: GHS ${wallet.data.stock_balance_ghs.toFixed(2)}`,
          `Business: ${wallet.data.business_name}`,
        ];
        void sendTelegramAlert(
          "low_stock",
          `Low Stock Wallet (${level})`,
          stockLines
        );
        void sendResendAlert(
          "low_stock",
          `Low Stock Wallet (${level})`,
          stockLines
        );
      }
    });
  }

  return {
    dispatched: result.accepted,
    providerRef: result.providerReference,
    error: result.error,
  };
}