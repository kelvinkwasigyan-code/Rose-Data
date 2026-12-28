import { NextResponse } from "next/server";
import { DEFAULT_NETWORK_STATUSES, type NetworkId, type NetworkSpeedStatus, type NetworkStatusMap } from "@/data/bundles";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  getAdminOrdersList,
  getAuditLogs,
  getBundleServerStockSummary,
} from "@/lib/admin-store";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const [{ orders, fromDatabase }, stockWallet, auditLogs] =
    await Promise.all([
      getAdminOrdersList(),
      getBundleServerStockSummary(),
      getAuditLogs(),
    ]);

  const paidOrders = orders.filter(
    (o) => o.status !== "pending" && o.status !== "failed" && o.status !== "refunded"
  );
  const deliveredCount = orders.filter((o) => o.status === "delivered").length;
  const failedOrPendingCount = orders.filter(
    (o) => o.status === "failed" || o.status === "pending"
  ).length;

  const todaysRevenueGhs = paidOrders.reduce((s, o) => s + o.priceGhs, 0);
  const netProfitGhs = paidOrders.reduce(
    (s, o) => s + Math.max(0, o.priceGhs - o.wholesaleCostGhs),
    0
  );
  const successRatePercent =
    orders.length > 0 ? Math.round((deliveredCount / orders.length) * 100) : 100;

  let networkStatuses: NetworkStatusMap = { ...DEFAULT_NETWORK_STATUSES };
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("network_statuses")
      .select("network, status");
    if (data && data.length > 0) {
      const next = { ...DEFAULT_NETWORK_STATUSES };
      for (const row of data) {
        next[row.network as NetworkId] = row.status as NetworkSpeedStatus;
      }
      networkStatuses = next;
    }
  }

  return NextResponse.json({
    kpis: {
      todaysRevenueGhs: Number(todaysRevenueGhs.toFixed(2)),
      netProfitGhs: Number(netProfitGhs.toFixed(2)),
      totalOrders: orders.length,
      successRatePercent,
      failedOrPendingCount,
    },
    stockWallet,
    health: {
      paystackWebhook: process.env.PAYSTACK_SECRET_KEY ? "Configured" : "Missing Key",
      supabaseDb: fromDatabase ? "Connected" : "Mock Fallback",
      networkStatuses,
    },
    auditLogs,
  });
}