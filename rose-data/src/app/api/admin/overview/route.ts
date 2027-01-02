import { NextResponse } from "next/server";
import {
  DEFAULT_NETWORK_STATUSES,
  type NetworkId,
  type NetworkSpeedStatus,
  type NetworkStatusMap,
} from "@/data/bundles";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  getAdminBundles,
  getAdminOrdersList,
  getAuditLogs,
  getBundleServerStockSummary,
  getStoreSettings,
  getWebhookLogs,
  syncInFlightOrdersWithBundleServer,
} from "@/lib/admin-store";
import {
  isAdminNumberManualOrder,
  type AdminTimeframe,
} from "@/lib/admin-types";
import { isBundleServerConfigured } from "@/lib/bundle-server";
import { getPaystackSecretKey } from "@/lib/paystack";
import { getSupabaseAdmin } from "@/lib/supabase";

function parseGbVolume(volume: string): number {
  const match = volume.match(/(\d+(?:\.\d+)?)\s*GB/i);
  if (match) return Number(match[1]);
  const mb = volume.match(/(\d+(?:\.\d+)?)\s*MB/i);
  if (mb) return Number(mb[1]) / 1024;
  return 0;
}

function getCutoffTimestamp(range: AdminTimeframe, now: Date): number {
  if (range === "today") {
    const start = new Date(now);
    start.setUTCHours(0, 0, 0, 0);
    return start.getTime();
  }
  if (range === "7d") {
    return now.getTime() - 7 * 24 * 60 * 60 * 1000;
  }
  if (range === "30d") {
    return now.getTime() - 30 * 24 * 60 * 60 * 1000;
  }
  return 0;
}

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawRange = searchParams.get("range");
  const timeframe: AdminTimeframe =
    rawRange === "today" || rawRange === "7d" || rawRange === "30d"
      ? rawRange
      : "all";

  const [
    { orders: rawOrders, fromDatabase },
    stockWallet,
    auditLogs,
    webhookLogs,
    settings,
    adminBundles,
  ] = await Promise.all([
    getAdminOrdersList(),
    getBundleServerStockSummary(),
    getAuditLogs(),
    getWebhookLogs(),
    getStoreSettings(),
    getAdminBundles(),
  ]);
  const orders = await syncInFlightOrdersWithBundleServer(rawOrders);
  const wholesaleById = new Map(
    adminBundles.map((b) => [b.id.toUpperCase(), b.wholesaleCostGhs])
  );

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setUTCHours(0, 0, 0, 0);
  const todayMs = startOfToday.getTime();
  const cutoffMs = getCutoffTimestamp(timeframe, now);

  const filteredOrders =
    cutoffMs > 0
      ? orders.filter((o) => new Date(o.createdAt).getTime() >= cutoffMs)
      : orders;

  const isPaidActive = (status: string) =>
    status !== "pending" && status !== "failed" && status !== "refunded";

  const paidInRange = filteredOrders.filter(
    (o) => isPaidActive(o.status) && !isAdminNumberManualOrder(o)
  );
  const todayOrders = orders.filter(
    (o) => new Date(o.createdAt).getTime() >= todayMs
  );
  const paidToday = todayOrders.filter(
    (o) => isPaidActive(o.status) && !isAdminNumberManualOrder(o)
  );

  const grossRevenueGhs = paidInRange.reduce((s, o) => s + o.priceGhs, 0);
  const todaysRevenueGhs = paidToday.reduce((s, o) => s + o.priceGhs, 0);
  const netProfitGhs = paidInRange.reduce((s, o) => {
    const wholesale =
      o.wholesaleCostGhs > 0
        ? o.wholesaleCostGhs
        : (wholesaleById.get(o.bundleId.toUpperCase()) ?? 0);
    return s + Math.max(0, o.priceGhs - wholesale);
  }, 0);

  const deliveredCount = filteredOrders.filter(
    (o) => o.status === "delivered"
  ).length;
  const processingCount = filteredOrders.filter(
    (o) => o.status === "processing" || o.status === "paid"
  ).length;
  const awaitingCount = orders.filter(
    (o) => o.status === "failed" || o.status === "pending"
  ).length;

  const ordersTodayDelivered = todayOrders.filter(
    (o) => o.status === "delivered"
  ).length;
  const ordersTodayProcessing = todayOrders.filter(
    (o) => o.status === "processing" || o.status === "paid"
  ).length;

  const gbSoldToday = paidToday.reduce(
    (s, o) => s + parseGbVolume(o.bundleVolume),
    0
  );
  const gbSoldTimeframe = paidInRange.reduce(
    (s, o) => s + parseGbVolume(o.bundleVolume),
    0
  );

  const gbByNetwork: Record<"MTN" | "Telecel" | "AT", number> = {
    MTN: 0,
    Telecel: 0,
    AT: 0,
  };
  for (const o of paidInRange) {
    gbByNetwork[o.network] = Number(
      (gbByNetwork[o.network] + parseGbVolume(o.bundleVolume)).toFixed(2)
    );
  }

  let networkStatuses: NetworkStatusMap = { ...DEFAULT_NETWORK_STATUSES };
  let activeAnnouncement: {
    id: string;
    title: string;
    message: string;
    priority: string;
  } | null = null;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const [{ data: statusRows }, { data: annRows }] = await Promise.all([
      supabase.from("network_statuses").select("network, status"),
      supabase
        .from("announcements")
        .select("id, title, message, priority")
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(1),
    ]);

    if (statusRows && statusRows.length > 0) {
      const next = { ...DEFAULT_NETWORK_STATUSES };
      for (const row of statusRows) {
        next[row.network as NetworkId] = row.status as NetworkSpeedStatus;
      }
      networkStatuses = next;
    }

    if (annRows && annRows.length > 0) {
      activeAnnouncement = {
        id: annRows[0].id as string,
        title: annRows[0].title as string,
        message: annRows[0].message as string,
        priority: annRows[0].priority as string,
      };
    }
  }

  return NextResponse.json({
    timeframe,
    kpis: {
      grossRevenueGhs: Number(grossRevenueGhs.toFixed(2)),
      todaysRevenueGhs: Number(todaysRevenueGhs.toFixed(2)),
      netProfitGhs: Number(netProfitGhs.toFixed(2)),
      totalOrders: filteredOrders.length,
      deliveredCount,
      processingCount,
      awaitingCount,
      failedOrPendingCount: awaitingCount,
      ordersTodayTotal: todayOrders.length,
      ordersTodayDelivered,
      ordersTodayProcessing,
      gbSoldToday: Number(gbSoldToday.toFixed(2)),
      gbSoldTimeframe: Number(gbSoldTimeframe.toFixed(2)),
      gbByNetwork,
    },
    stockWallet,
    health: {
      paystackWebhook: getPaystackSecretKey() ? "Configured" : "Missing Key",
      supabaseDb: fromDatabase ? "Connected" : "Mock Fallback",
      bundleServer: isBundleServerConfigured() ? "Configured" : "Preview Mode",
      networkStatuses,
      dispatchLocked: settings.dispatchLocked,
    },
    activeAnnouncement,
    badges: {
      totalOrders: orders.length,
      awaitingCount,
      webhooksCount: webhookLogs.length,
    },
    recentOrders: filteredOrders.slice(0, 6),
    auditLogs,
  }, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}