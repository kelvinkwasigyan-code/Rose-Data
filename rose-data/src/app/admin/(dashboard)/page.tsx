"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Database,
  History,
  Megaphone,
  PackageCheck,
  Plus,
  RefreshCw,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  AdminAnnouncementModal,
  ManualDispatchModal,
  PaystackPaymentsModal,
} from "@/components/admin/AdminModals";
import type { AdminOverviewPayload, AdminTimeframe } from "@/lib/admin-types";

const TIMEFRAME_OPTIONS: { id: AdminTimeframe; label: string }[] = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
];

export default function AdminOverviewPage() {
  const [timeframe, setTimeframe] = useState<AdminTimeframe>("all");
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [paymentsOpen, setPaymentsOpen] = useState(false);
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [announceOpen, setAnnounceOpen] = useState(false);

  const loadOverview = async (range: AdminTimeframe = timeframe) => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/admin/overview?range=${range}`);
      if (res.ok) {
        const json = (await res.json()) as AdminOverviewPayload;
        setData(json);
      }
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/overview?range=${timeframe}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: AdminOverviewPayload | null) => {
        if (active && json) setData(json);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [timeframe]);

  const walletStatus = data?.stockWallet.status ?? "Normal";
  const walletBadgeStyle =
    walletStatus === "Critical"
      ? "border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]"
      : walletStatus === "Warning"
        ? "border-[#FCD34D] bg-[#FEF3C7] text-[#92400E]"
        : "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]";

  return (
    <div className="space-y-6">
      {/* Header + Timeframe + Quick Actions */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#F3DCE3] pb-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D64572]">
            Operations Command
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#2E1A22] sm:text-3xl">
            Executive Dashboard
          </h1>
          <p className="mt-1 text-xs font-medium text-[#7A5965] sm:text-sm">
            Live Storefront sales, Paystack payments, and Bundle Server
            fulfillment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="grid w-full grid-cols-2 gap-1 rounded-2xl border border-[#F3DCE3] bg-white p-1 shadow-rose-card sm:inline-flex sm:w-auto sm:rounded-full">
            {TIMEFRAME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTimeframe(opt.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  timeframe === opt.id
                    ? "bg-rose-cta-gradient text-white shadow-rose-button"
                    : "text-[#7A5965] hover:text-[#2E1A22]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setDispatchOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-white px-3.5 py-2 text-xs font-semibold text-[#2E1A22] shadow-rose-card hover:bg-[#FFF7F9] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 text-[#D64572]" />
            <span>Dispatch</span>
          </button>

          <button
            type="button"
            onClick={() => setAnnounceOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-white px-3.5 py-2 text-xs font-semibold text-[#2E1A22] shadow-rose-card hover:bg-[#FFF7F9] whitespace-nowrap"
          >
            <Megaphone className="h-3.5 w-3.5 text-[#D64572]" />
            <span>Announce</span>
          </button>

          <button
            type="button"
            onClick={() => void loadOverview()}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-cta-gradient px-4 py-2 text-xs font-semibold text-white shadow-rose-button disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* Live Announcement Banner */}
      {data?.activeAnnouncement && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#F3DCE3] bg-white px-4 py-3 shadow-rose-card">
          <div className="flex items-start gap-2.5">
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#D64572]" />
            <div>
              <p className="text-xs font-bold text-[#2E1A22]">
                Live Notice: {data.activeAnnouncement.title}
              </p>
              <p className="text-xs font-medium text-[#7A5965]">
                {data.activeAnnouncement.message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAnnounceOpen(true)}
            className="rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-1 text-xs font-semibold text-[#D64572] whitespace-nowrap"
          >
            Update
          </button>
        </div>
      )}

      {/* Carrier & Gateway Health Strip */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#F3DCE3] bg-white px-4 py-3 shadow-rose-card">
        <span className="text-xs font-bold uppercase tracking-wider text-[#7A5965]">
          Carrier &amp; Gateway Health:
        </span>
        {(["MTN", "Telecel", "AT"] as const).map((net) => {
          const st = data?.health.networkStatuses[net] ?? "Normal";
          const dot =
            st === "Fast"
              ? "bg-[#10B981]"
              : st === "Delayed"
                ? "bg-[#DC2626]"
                : "bg-[#F59E0B]";
          return (
            <span
              key={net}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-2.5 py-1 text-xs font-semibold text-[#2E1A22]"
            >
              <span className={`h-2 w-2 rounded-full ${dot}`} />
              {net}: {st}
            </span>
          );
        })}
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-2.5 py-1 text-xs font-semibold text-[#2E1A22]">
          <Database className="h-3 w-3 text-[#D64572]" />
          DB: {data?.health.supabaseDb ?? "—"}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-2.5 py-1 text-xs font-semibold text-[#2E1A22]">
          Paystack: {data?.health.paystackWebhook ?? "—"}
        </span>
      </div>

      {/* 4-Card Primary Bento KPI Strip */}
      <section
        aria-label="Primary Bento KPIs"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {/* 1. Gross Revenue (Clickable -> Paystack History) */}
        <button
          type="button"
          onClick={() => setPaymentsOpen(true)}
          className="flex flex-col justify-between rounded-2xl border border-[#F3DCE3] bg-white p-3.5 text-left shadow-rose-card transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#D64572] sm:rounded-3xl sm:p-5"
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#7A5965]">
              Gross Revenue
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF0F4] text-[#D64572]">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <p className="font-sans text-lg font-bold text-[#2E1A22] tabular-slashed sm:text-2xl">
              {data ? `GHS ${data.kpis.grossRevenueGhs.toFixed(2)}` : "—"}
            </p>
            <p className="mt-1 text-xs font-semibold text-[#D64572] tabular-slashed">
              Net Profit:{" "}
              {data ? `GHS ${data.kpis.netProfitGhs.toFixed(2)}` : "—"} • View
              Paystack
            </p>
          </div>
        </button>

        {/* 2. Bundle Server Stock Wallet */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#F3DCE3] bg-white p-3.5 shadow-rose-card sm:rounded-3xl sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#7A5965]">
              Bundle Server Stock
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${walletBadgeStyle}`}
            >
              {walletStatus}
            </span>
          </div>
          <div className="mt-3">
            <p className="font-sans text-lg font-bold text-[#2E1A22] tabular-slashed sm:text-2xl">
              {data ? `GHS ${data.stockWallet.balanceGhs.toFixed(2)}` : "—"}
            </p>
            <p className="mt-1 text-xs font-medium text-[#7A5965] tabular-slashed">
              Provider Profit:{" "}
              {data
                ? `GHS ${data.stockWallet.earnedProfitGhs.toFixed(2)}`
                : "—"}
            </p>
          </div>
        </div>

        {/* 3. Delivered Orders + Awaiting Pill */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#F3DCE3] bg-white p-3.5 shadow-rose-card sm:rounded-3xl sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#7A5965]">
              Delivered Orders
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF0F4] text-[#D64572]">
              <PackageCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <p className="font-sans text-lg font-bold text-[#2E1A22] tabular-slashed sm:text-2xl">
              {data ? `${data.kpis.deliveredCount}` : "—"}
              <span className="ml-1.5 text-sm font-semibold text-[#7A5965]">
                / {data ? data.kpis.totalOrders : "—"}
              </span>
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-medium text-[#7A5965] tabular-slashed">
              <span>{data ? data.kpis.processingCount : 0} processing</span>
              {data && data.kpis.awaitingCount > 0 && (
                <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-xs font-bold text-[#B91C1C]">
                  {data.kpis.awaitingCount} awaiting
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 4. Storefront Profit & Data Volume */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#F3DCE3] bg-white p-3.5 shadow-rose-card sm:rounded-3xl sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#7A5965]">
              Storefront Volume
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF0F4] text-[#D64572]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3">
            <p className="font-sans text-lg font-bold text-[#2E1A22] tabular-slashed sm:text-2xl">
              {data ? `${data.kpis.gbSoldTimeframe.toFixed(1)} GB` : "—"}
            </p>
            <p className="mt-1 text-xs font-medium text-[#7A5965] tabular-slashed">
              MTN {data?.kpis.gbByNetwork.MTN ?? 0} • Telecel{" "}
              {data?.kpis.gbByNetwork.Telecel ?? 0} • AT{" "}
              {data?.kpis.gbByNetwork.AT ?? 0} GB
            </p>
          </div>
        </div>
      </section>

      {/* 2-Card Daily Volume Strip */}
      <section
        aria-label="Daily volume summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        <div className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card">
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-sm font-bold text-[#2E1A22]">
              Orders Today (Since 12:00 AM)
            </h2>
            <Activity className="h-4 w-4 text-[#D64572]" />
          </div>
          <p className="mt-3 font-sans text-2xl font-bold text-[#2E1A22] tabular-slashed">
            {data ? data.kpis.ordersTodayTotal : "—"} Orders
          </p>
          <p className="mt-1 text-xs font-medium text-[#7A5965] tabular-slashed">
            {data?.kpis.ordersTodayDelivered ?? 0} delivered •{" "}
            {data?.kpis.ordersTodayProcessing ?? 0} processing • Today Revenue
            GHS {data ? data.kpis.todaysRevenueGhs.toFixed(2) : "0.00"}
          </p>
        </div>

        <div className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card">
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-sm font-bold text-[#2E1A22]">
              GB Sold Today
            </h2>
            <TrendingUp className="h-4 w-4 text-[#D64572]" />
          </div>
          <p className="mt-3 font-sans text-2xl font-bold text-[#2E1A22] tabular-slashed">
            {data ? `${data.kpis.gbSoldToday.toFixed(1)} GB` : "—"}
          </p>
          <p className="mt-1 text-xs font-medium text-[#7A5965] tabular-slashed">
            Selected timeframe total:{" "}
            {data ? `${data.kpis.gbSoldTimeframe.toFixed(1)} GB` : "—"}
          </p>
        </div>
      </section>

      {/* Recent Audit Activity */}
      <section
        aria-labelledby="recent-audit-heading"
        className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-[#F3DCE3] pb-4">
          <div className="flex items-center gap-2.5">
            <History className="h-4 w-4 text-[#D64572]" />
            <h2
              id="recent-audit-heading"
              className="font-sans text-base font-bold text-[#2E1A22]"
            >
              Recent Operations Trail
            </h2>
          </div>
          <span className="text-xs font-semibold text-[#7A5965]">
            {data?.stockWallet.note ?? "Bundle Server"}
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          {(data?.auditLogs ?? []).slice(0, 6).map((log) => (
            <div
              key={log.id}
              className="flex flex-col justify-between gap-1 rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-4 py-3 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#2E1A22] tabular-slashed">
                  <span className="text-[#D64572]">{log.action}</span> •{" "}
                  {log.target}
                </p>
                <p className="truncate text-xs font-medium text-[#7A5965]">
                  {log.details}
                </p>
              </div>
              <span className="shrink-0 text-xs font-medium text-[#7A5965] tabular-slashed">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </section>

      <PaystackPaymentsModal
        open={paymentsOpen}
        onClose={() => setPaymentsOpen(false)}
      />
      <ManualDispatchModal
        open={dispatchOpen}
        onClose={() => setDispatchOpen(false)}
        onDispatched={() => void loadOverview()}
      />
      <AdminAnnouncementModal
        open={announceOpen}
        onClose={() => setAnnounceOpen(false)}
        onPublished={() => void loadOverview()}
      />
    </div>
  );
}
