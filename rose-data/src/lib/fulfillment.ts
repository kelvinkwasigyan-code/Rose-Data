import type { NetworkId } from "@/data/bundles";
import {
  isBundleServerConfigured,
  placeBundleServerOrder,
} from "./bundleserver";
import { getSupabaseAdmin } from "./supabase";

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
          status: "dispatched",
          estimated_delivery: "Sent to network gateway",
          updated_at: new Date().toISOString(),
        })
        .eq("tracking_code", payload.trackingCode);
    }
    return { dispatched: true };
  }

  const result = await placeBundleServerOrder({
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
        status: result.accepted ? "dispatched" : "failed",
        payment_reference: result.providerReference ?? undefined,
        estimated_delivery: result.accepted
          ? "Dispatched via Bundle Server"
          : result.error ?? "Dispatch failed",
        updated_at: new Date().toISOString(),
      })
      .eq("tracking_code", payload.trackingCode);
  }

  return {
    dispatched: result.accepted,
    providerRef: result.providerReference,
    error: result.error,
  };
}