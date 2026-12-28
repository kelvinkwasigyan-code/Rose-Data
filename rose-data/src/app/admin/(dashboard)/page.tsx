"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  History,
  RefreshCw,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { AdminOverviewPayload } from "@/lib/admin-types";

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadOverview = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/overview");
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
    fetch("/api/admin/overview")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: AdminOverviewPayload | null) => {
        if (active && json) setData(json);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const walletStatus = data?.stockWallet.status ?? "Normal";
  const walletBadgeStyle =
    walletStatus === "Critical"
      ? "border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]"
      : walletStatus === "Warning"
        ? "border-[#FCD34D] bg-[#FEF3C7] text-[#92400E]"
        : "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]";

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#F3DCE3] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D64572]">
            Rose Data Operations
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#2E1A22] sm:text-3xl">
            Executive Dashboard
          </h1>
          <p className="mt-1 text-xs font-medium text-[#7A5965] sm:text-sm">
            Real-time sales performance, Bundle Server stock wallet, and audit
            activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-white px-4 py-2 text-xs font-semibold text-[#2E1A22] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
          >
            <span>Manage Orders</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#D64572]" />
          </Link>
          <button
            type="button"
            onClick={() => void loadOverview()}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-cta-gradient px-4 py-2 text-xs font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Grid */}
      <section
        aria-label="Key performance indicators"
        className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
      >
        {[
          {
            label: "Today's Revenue",
            value: data ? `GHS ${data.kpis.todaysRevenueGhs.toFixed(2)}` : "—",
            sub: "Paid & active",
            accent: "text-[#2E1A22]",
            icon: TrendingUp,
          },
          {
            label: "Net Profit",
            value: data ? `GHS ${data.kpis.netProfitGhs.toFixed(2)}` : "—",
            sub: "After wholesale cost",
            accent: "text-[#D64572]",
            icon: Wallet,
          },
          {
            label: "Total Orders",
            value: data ? `${data.kpis.totalOrders}` : "—",
            sub: "All networks",
            accent: "text-[#2E1A22]",
            icon: Activity,
          },
          {
            label: "Failed / Pending",
            value: data ? `${data.kpis.failedOrPendingCount}` : "—",
            sub: "Needs attention",
            accent: "text-[#B91C1C]",
            icon: AlertTriangle,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="flex flex-col justify-between rounded-2xl border border-[#F3DCE3] bg-white p-4 shadow-rose-card sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#7A5965]">
                  {kpi.label}
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FFF0F4] text-[#D64572]">
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-3">
                <p
                  className={`font-sans text-lg font-bold tabular-slashed sm:text-xl ${kpi.accent}`}
                >
                  {kpi.value}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#7A5965]">
                  {kpi.sub}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Bundle Server Stock Wallet Card */}
        <section
          aria-labelledby="stock-wallet-heading"
          className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6 lg:col-span-5"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#F3DCE3] pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-cta-gradient text-white shadow-rose-button">
                <Wallet className="h-5 w-5" />
              </span>
              <div>
                <h2
                  id="stock-wallet-heading"
                  className="font-sans text-base font-bold text-[#2E1A22]"
                >
                  Bundle Server Wallet
                </h2>
                <p className="text-xs font-medium text-[#7A5965]">
                  {data?.stockWallet.businessName ?? "Reseller Stock"}
                </p>
              </div>
            </div>

            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${walletBadgeStyle}`}
            >
              {walletStatus}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] p-4">
              <p className="text-xs font-medium text-[#7A5965]">
                Available Stock
              </p>
              <p className="mt-1 font-sans text-xl font-bold text-[#2E1A22] tabular-slashed sm:text-2xl">
                {data ? `GHS ${data.stockWallet.balanceGhs.toFixed(2)}` : "—"}
              </p>
            </div>
            <div className="rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] p-4">
              <p className="text-xs font-medium text-[#7A5965]">
                Earned Profit
              </p>
              <p className="mt-1 font-sans text-xl font-bold text-[#D64572] tabular-slashed sm:text-2xl">
                {data
                  ? `GHS ${data.stockWallet.earnedProfitGhs.toFixed(2)}`
                  : "—"}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-[#F3DCE3]/80 bg-[#FFF7F9] px-3.5 py-2.5 text-xs font-medium text-[#7A5965] tabular-slashed">
            <span>Alert thresholds</span>
            <span className="font-semibold text-[#2E1A22]">
              Warn &le; GHS 150 • Crit &le; GHS 50
            </span>
          </div>
        </section>

        {/* Recent Admin Audit Log */}
        <section
          aria-labelledby="audit-log-heading"
          className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6 lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#F3DCE3] pb-4">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#D64572]" />
              <h2
                id="audit-log-heading"
                className="font-sans text-base font-bold text-[#2E1A22]"
              >
                Recent Admin Activity
              </h2>
            </div>

            <Link
              href="/admin/settings"
              className="text-xs font-semibold text-[#D64572] hover:underline whitespace-nowrap"
            >
              View all logs
            </Link>
          </div>

          <div className="mt-3 divide-y divide-[#F3DCE3]/80">
            {(data?.auditLogs ?? []).slice(0, 6).map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-1.5 py-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#FCE7EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#D64572]">
                      {log.action}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#2E1A22] tabular-slashed">
                      {log.target}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-medium text-[#7A5965]">
                    {log.details}
                  </p>
                </div>

                <span className="shrink-0 text-xs font-medium text-[#7A5965] tabular-slashed">
                  {log.actorEmail}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}