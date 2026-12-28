"use client";

import { useEffect, useState } from "react";
import { Award, Search, Users, X } from "lucide-react";
import type {
  AdminCustomerSummary,
  CustomerTier,
} from "@/app/api/admin/customers/route";

function tierBadgeStyle(tier: CustomerTier): string {
  if (tier === "VIP Buyer") {
    return "border-[#F5C2D3] bg-[#FFF0F4] text-[#D64572]";
  }
  if (tier === "Frequent Buyer") {
    return "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]";
  }
  if (tier === "Returning") {
    return "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]";
  }
  return "border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965]";
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomerSummary[]>([]);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<
    "all" | "frequent" | "returning" | "new"
  >("all");
  const [selected, setSelected] = useState<AdminCustomerSummary | null>(null);

  useEffect(() => {
    let active = true;
    const poll = () => {
      fetch("/api/admin/customers")
        .then((res) => (res.ok ? res.json() : null))
        .then((json: { customers?: AdminCustomerSummary[] } | null) => {
          if (active && json?.customers) setCustomers(json.customers);
        })
        .catch(() => {});
    };

    poll();
    const timer = window.setInterval(poll, 15000);
    window.addEventListener("focus", poll);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", poll);
    };
  }, []);

  const q = search.trim().toLowerCase();
  const filtered = customers.filter((c) => {
    if (
      tierFilter === "frequent" &&
      c.tier !== "Frequent Buyer" &&
      c.tier !== "VIP Buyer"
    ) {
      return false;
    }
    if (tierFilter === "returning" && c.tier !== "Returning") return false;
    if (tierFilter === "new" && c.tier !== "New") return false;
    if (!q) return true;
    return (
      c.phoneNumber.includes(q) || c.name.toLowerCase().includes(q)
    );
  });

  const frequentCount = customers.filter(
    (c) => c.tier === "Frequent Buyer" || c.tier === "VIP Buyer"
  ).length;
  const totalSpend = customers.reduce((sum, c) => sum + c.totalSpentGhs, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#D64572]">
          Buyer Directory
        </p>
        <h1 className="mt-1 font-serif text-2xl font-semibold text-[#2E1A22] sm:text-3xl">
          Customers &amp; Frequent Buyers
        </h1>
        <p className="mt-1 text-xs font-medium text-[#7A5965] sm:text-sm">
          Customer profiles built from real purchases. Buyers with 3+ orders are
          tagged Frequent Buyers (5+ for VIP).
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
        <div className="min-w-0 rounded-2xl border border-[#F3DCE3] bg-white p-3.5 shadow-rose-card sm:p-4">
          <p className="text-[11px] font-semibold text-[#7A5965] sm:text-xs">
            Total Customers
          </p>
          <p className="mt-1 font-sans text-lg font-bold text-[#2E1A22] tabular-slashed sm:text-2xl">
            {customers.length}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-3.5 shadow-rose-card sm:p-4">
          <p className="text-[11px] font-semibold text-[#065F46] sm:text-xs">
            Frequent &amp; VIP
          </p>
          <p className="mt-1 font-sans text-lg font-bold text-[#064E3B] tabular-slashed sm:text-2xl">
            {frequentCount}
          </p>
        </div>
        <div className="col-span-2 min-w-0 rounded-2xl border border-[#F5C2D3] bg-[#FFF0F4]/60 p-3.5 shadow-rose-card sm:col-span-1 sm:p-4">
          <p className="text-[11px] font-semibold text-[#D64572] sm:text-xs">
            Total Spend
          </p>
          <p className="mt-1 font-sans text-lg font-bold text-[#2E1A22] tabular-slashed sm:text-2xl">
            GHS {totalSpend.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5965]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name or phone number"
            className="w-full rounded-2xl border border-[#F3DCE3] bg-white py-2.5 pl-10 pr-4 text-xs font-medium text-[#2E1A22] shadow-rose-card tabular-slashed"
          />
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-[#F3DCE3] bg-white p-1 shadow-rose-card sm:inline-flex">
          {(
            [
              { id: "all", label: "All" },
              { id: "frequent", label: "Frequent" },
              { id: "returning", label: "Returning" },
              { id: "new", label: "New" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTierFilter(opt.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                tierFilter === opt.id
                  ? "bg-rose-cta-gradient text-white shadow-rose-button"
                  : "text-[#7A5965] hover:text-[#2E1A22]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-[#F3DCE3] bg-white p-10 text-center shadow-rose-card">
          <Users className="mx-auto h-7 w-7 text-[#D64572]/60" />
          <p className="mt-2 text-sm font-bold text-[#2E1A22]">
            No customers found yet
          </p>
          <p className="mt-1 text-xs font-medium text-[#7A5965]">
            Customers will appear here automatically as orders are placed.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-3xl border border-[#F3DCE3] bg-white shadow-rose-card lg:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#F3DCE3] bg-[#FFF7F9] font-semibold uppercase tracking-wider text-[#7A5965]">
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Networks</th>
                  <th className="px-4 py-3">Total Spent</th>
                  <th className="px-4 py-3 text-right">Last Purchase</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3DCE3]">
                {filtered.map((c) => (
                  <tr
                    key={c.phoneNumber}
                    onClick={() => setSelected(c)}
                    className="cursor-pointer hover:bg-[#FFF7F9]/80"
                  >
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#2E1A22]">{c.name}</p>
                      <p className="text-[11px] font-semibold text-[#D64572] tabular-slashed">
                        {c.phoneNumber}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tierBadgeStyle(
                          c.tier
                        )}`}
                      >
                        {(c.tier === "Frequent Buyer" ||
                          c.tier === "VIP Buyer") && (
                          <Award className="h-3 w-3" />
                        )}
                        {c.tier}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-[#2E1A22] tabular-slashed">
                      {c.totalOrders} ({c.deliveredOrders} delivered)
                    </td>
                    <td className="px-4 py-3 font-medium text-[#7A5965]">
                      {c.networks.join(" • ")}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#2E1A22] tabular-slashed">
                      GHS {c.totalSpentGhs.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-[#7A5965] tabular-slashed">
                      {new Date(c.lastOrderAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 lg:hidden">
            {filtered.map((c) => (
              <button
                key={c.phoneNumber}
                type="button"
                onClick={() => setSelected(c)}
                className="w-full rounded-2xl border border-[#F3DCE3] bg-white p-4 text-left shadow-rose-card"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#2E1A22]">
                      {c.name}
                    </p>
                    <p className="text-xs font-semibold text-[#D64572] tabular-slashed">
                      {c.phoneNumber}
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tierBadgeStyle(
                      c.tier
                    )}`}
                  >
                    {(c.tier === "Frequent Buyer" ||
                      c.tier === "VIP Buyer") && <Award className="h-3 w-3" />}
                    {c.tier}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#F3DCE3] pt-2.5 text-xs font-semibold text-[#7A5965] tabular-slashed">
                  <span>
                    {c.totalOrders} order{c.totalOrders === 1 ? "" : "s"} •{" "}
                    {c.networks.join(", ")}
                  </span>
                  <span className="font-bold text-[#2E1A22]">
                    GHS {c.totalSpentGhs.toFixed(2)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Customer Purchase History Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Customer order history"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => setSelected(null)}
            className="fixed inset-0 bg-[#2E1A22]/40 backdrop-blur-xs"
          />
          <div className="relative z-10 flex max-h-[85svh] w-full max-w-lg flex-col rounded-3xl border border-[#F3DCE3] bg-white p-6 shadow-rose-sheet">
            <div className="flex items-start justify-between gap-3 border-b border-[#F3DCE3] pb-4">
              <div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tierBadgeStyle(
                    selected.tier
                  )}`}
                >
                  {selected.tier}
                </span>
                <h2 className="mt-1.5 font-sans text-lg font-bold text-[#2E1A22]">
                  {selected.name}
                </h2>
                <p className="text-xs font-semibold text-[#D64572] tabular-slashed">
                  {selected.phoneNumber} • {selected.totalOrders} orders • GHS{" "}
                  {selected.totalSpentGhs.toFixed(2)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close customer details"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
              {selected.orders.map((o) => (
                <div
                  key={o.trackingCode}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] p-3 text-xs tabular-slashed"
                >
                  <div>
                    <p className="font-bold text-[#2E1A22]">
                      {o.trackingCode} • {o.network} {o.bundleVolume}
                    </p>
                    <p className="text-[11px] font-medium text-[#7A5965]">
                      {new Date(o.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#2E1A22]">
                      GHS {o.priceGhs.toFixed(2)}
                    </p>
                    <span className="text-[11px] font-semibold capitalize text-[#D64572]">
                      {o.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
