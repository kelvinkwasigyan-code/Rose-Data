import type { Metadata } from "next";
import Script from "next/script";
import { connection } from "next/server";
import { Suspense } from "react";
import { RoseDataStorefront } from "@/components/RoseDataStorefront";
import {
  DEFAULT_NETWORK_STATUSES,
  type DataBundle,
  type NetworkId,
  type NetworkSpeedStatus,
  type NetworkStatusMap,
} from "@/data/bundles";
import { getAdminBundles, getStoreSettings } from "@/lib/admin-store";
import { getSupabaseAdmin } from "@/lib/supabase";

export const metadata: Metadata = {
  manifest: "/manifest.webmanifest",
};

async function getInitialNetworkStatuses(): Promise<NetworkStatusMap> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("network_statuses")
      .select("network, status");

    if (!error && data && data.length > 0) {
      const map: NetworkStatusMap = { ...DEFAULT_NETWORK_STATUSES };
      for (const row of data) {
        const net = row.network as NetworkId;
        const st = row.status as NetworkSpeedStatus;
        if (
          (net === "MTN" || net === "Telecel" || net === "AT") &&
          (st === "Fast" || st === "Normal" || st === "Delayed" || st === "Paused")
        ) {
          map[net] = st;
        }
      }
      return map;
    }
  }
  return { ...DEFAULT_NETWORK_STATUSES };
}

async function StorefrontLoader() {
  await connection();
  const [adminBundles, networkStatuses, settings] = await Promise.all([
    getAdminBundles(),
    getInitialNetworkStatuses(),
    getStoreSettings(),
  ]);

  const initialBundles: DataBundle[] = adminBundles
    .filter((b) => b.inStock)
    .map((b) => ({
      id: b.id,
      network: b.network,
      volume: b.volume,
      priceGhs: b.priceGhs,
      validity: b.validity,
      tagline: b.tagline,
      popular: b.popular,
    }));

  return (
    <RoseDataStorefront
      initialBundles={initialBundles}
      initialNetworkStatuses={networkStatuses}
      initialSettings={{
        marqueeText: settings.marqueeText,
        marqueeEnabled: settings.marqueeEnabled,
        maintenanceMode: settings.maintenanceMode,
        maintenanceMessage: settings.maintenanceMessage,
        paystackFeeMode: settings.paystackFeeMode,
      }}
    />
  );
}

export default function Home() {
  return (
    <>
      <Suspense fallback={<div className="min-h-svh bg-[var(--bg-blush)]" />}>
        <StorefrontLoader />
      </Suspense>
      <Script src="/chat-widget.js" strategy="afterInteractive" />
    </>
  );
}