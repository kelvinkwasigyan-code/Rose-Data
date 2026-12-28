"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  RefreshCw,
  Search,
  Send,
  X,
} from "lucide-react";
import { NETWORK_META, type NetworkId } from "@/data/bundles";
import type { AdminOrder, AdminOrderStatus } from "@/lib/admin-types";

const ORDER_STATUSES: AdminOrderStatus[] = [
  "pending",
  "paid",
  "processing",
  "delivered",
  "failed",
  "refunded",
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [allFiltered, setAllFiltered] = useState<AdminOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState("");
  const [network, setNetwork] = useState<"All" | NetworkId>("All");
  const [status, setStatus] = useState<"All" | AdminOrderStatus>("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    const params = new URLSearchParams({
      search,
      network,
      status,
      from: fromDate,
      to: toDate,
      page: String(page),
      pageSize: "8",
    });
    const res = await fetch(`/api/admin/orders?${params.toString()}`);
    if (!res.ok) return;
    const json = (await res.json()) as {
      orders: AdminOrder[];
      allFiltered: AdminOrder[];
      total: number;
      totalPages: number;
    };
    setOrders(json.orders);
    setAllFiltered(json.allFiltered);
    setTotal(json.total);
    setTotalPages(json.totalPages);
  }, [search, network, status, fromDate, toDate, page]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      search,
      network,
      status,
      from: fromDate,
      to: toDate,
      page: String(page),
      pageSize: "8",
    });
    fetch(`/api/admin/orders?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          json: {
            orders: AdminOrder[];
            allFiltered: AdminOrder[];
            total: number;
            totalPages: number;
          } | null
        ) => {
          if (!active || !json) return;
          setOrders(json.orders);
          setAllFiltered(json.allFiltered);
          setTotal(json.total);
          setTotalPages(json.totalPages);
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [search, network, status, fromDate, toDate, page]);

  const openDrawer = (order: AdminOrder) => {
    setSelectedOrder(order);
    setAdminNote(order.adminNote ?? "");
    setActionFeedback(null);
  };

  const runRowAction = async (
    action:
      | "recheck_paystack"
      | "retry_bundle_server"
      | "sync_status"
      | "update_status",
    extra?: { status?: AdminOrderStatus }
  ) => {
    if (!selectedOrder || actionBusy) return;
    setActionBusy(true);
    setActionFeedback(null);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingCode: selectedOrder.trackingCode,
          action,
          status: extra?.status,
          adminNote: adminNote.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        status?: AdminOrderStatus;
        providerReference?: string;
        error?: string;
      };
      if (!res.ok) {
        setActionFeedback(json.error ?? "Action failed.");
        return;
      }
      setActionFeedback(
        `Updated ${selectedOrder.trackingCode} → ${json.status ?? "done"}`
      );
      await fetchOrders();
      setSelectedOrder((prev) =>
        prev
          ? {
              ...prev,
              status: json.status ?? prev.status,
              providerReference:
                json.providerReference ?? prev.providerReference,
              adminNote: adminNote.trim() || prev.adminNote,
            }
          : null
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Tracking Code",
      "Network",
      "Bundle",
      "Price GHS",
      "Wholesale GHS",
      "Phone",
      "Paystack Reference",
      "Supplier",
      "Status",
      "Created At",
    ];
    const rows = allFiltered.map((o) => [
      o.trackingCode,
      o.network,
      o.bundleVolume,
      o.priceGhs.toFixed(2),
      o.wholesaleCostGhs.toFixed(2),
      o.phoneNumber,
      o.paystackReference,
      o.supplier,
      o.status,
      o.createdAt,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rose-data-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#2E1A22] sm:text-3xl">
            Orders Management
          </h1>
          <p className="mt-1 text-xs font-medium text-[#7A5965] sm:text-sm tabular-slashed">
            {total} matching orders across MTN, Telecel, and AT.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-full bg-rose-cta-gradient px-4 py-2 text-xs font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-3xl border border-[#F3DCE3] bg-white p-4 shadow-rose-card sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5965]" />
          <input
            type="text"
            aria-label="Search RD code, phone, or Paystack reference"
            placeholder="RD-XXXX, phone, or Paystack ref..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] py-2 pl-9 pr-3 text-xs font-medium text-[#2E1A22] tabular-slashed focus:border-[#D64572] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
          />
        </div>

        <select
          aria-label="Filter by network"
          value={network}
          onChange={(e) => {
            setPage(1);
            setNetwork(e.target.value as "All" | NetworkId);
          }}
          className="rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-semibold text-[#2E1A22]"
        >
          <option value="All">All Networks</option>
          <option value="MTN">MTN</option>
          <option value="Telecel">Telecel</option>
          <option value="AT">AT</option>
        </select>

        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value as "All" | AdminOrderStatus);
          }}
          className="rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-semibold capitalize text-[#2E1A22]"
        >
          <option value="All">All Statuses</option>
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          <input
            type="date"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => {
              setPage(1);
              setFromDate(e.target.value);
            }}
            className="w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-2.5 py-2 text-xs font-medium text-[#2E1A22]"
          />
          <input
            type="date"
            aria-label="To date"
            value={toDate}
            onChange={(e) => {
              setPage(1);
              setToDate(e.target.value);
            }}
            className="w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-2.5 py-2 text-xs font-medium text-[#2E1A22]"
          />
        </div>
      </div>

      <div className="hidden overflow-x-auto rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card md:block">
        <table className="w-full min-w-[740px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#F3DCE3] text-xs font-semibold text-[#7A5965]">
              <th className="pb-3 pr-4">Tracking</th>
              <th className="pb-3 pr-4">Network &amp; Bundle</th>
              <th className="pb-3 pr-4">Recipient</th>
              <th className="pb-3 pr-4">Paystack Ref</th>
              <th className="pb-3 pr-4">Supplier</th>
              <th className="pb-3 pr-4">Amount</th>
              <th className="pb-3 pr-4">Status</th>
              <th className="pb-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3DCE3]/70">
            {orders.map((order) => {
              const netMeta = NETWORK_META[order.network];
              return (
                <tr key={order.trackingCode}>
                  <td className="py-3 pr-4 font-mono text-xs font-bold text-[#2E1A22] tabular-slashed">
                    {order.trackingCode}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`mr-2 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${netMeta.badgeBg} ${netMeta.badgeText} ${netMeta.badgeBorder}`}
                    >
                      {order.network}
                    </span>
                    <span className="text-xs font-semibold text-[#2E1A22] tabular-slashed">
                      {order.bundleVolume}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs font-medium text-[#7A5965] tabular-slashed">
                    {order.phoneNumber}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs font-medium text-[#7A5965] tabular-slashed">
                    {order.paystackReference}
                  </td>
                  <td className="py-3 pr-4 text-xs font-semibold text-[#2E1A22]">
                    {order.supplier}
                  </td>
                  <td className="py-3 pr-4 text-xs font-bold text-[#2E1A22] tabular-slashed">
                    GHS {order.priceGhs.toFixed(2)}
                  </td>
                  <td className="py-3 pr-4">
                    <span className="inline-flex rounded-full bg-[#FCE7EE] px-2.5 py-0.5 text-xs font-semibold capitalize text-[#D64572]">
                      {order.status}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openDrawer(order)}
                      className="rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-1 text-xs font-semibold text-[#2E1A22] hover:bg-[#FFF0F4] whitespace-nowrap"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {orders.map((order) => {
          const netMeta = NETWORK_META[order.network];
          return (
            <div
              key={order.trackingCode}
              className="rounded-2xl border border-[#F3DCE3] bg-white p-4 shadow-rose-card"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#2E1A22] tabular-slashed">
                    {order.trackingCode}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${netMeta.badgeBg} ${netMeta.badgeText} ${netMeta.badgeBorder}`}
                  >
                    {order.network}
                  </span>
                </div>
                <span className="rounded-full bg-[#FCE7EE] px-2.5 py-0.5 text-xs font-semibold capitalize text-[#D64572]">
                  {order.status}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#2E1A22] tabular-slashed">
                  {order.bundleVolume} • {order.phoneNumber}
                </span>
                <span className="font-bold text-[#D64572] tabular-slashed">
                  GHS {order.priceGhs.toFixed(2)}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F3DCE3] pt-2.5">
                <span className="text-xs font-medium text-[#7A5965]">
                  Supplier: {order.supplier}
                </span>
                <button
                  type="button"
                  onClick={() => openDrawer(order)}
                  className="rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-1 text-xs font-semibold text-[#2E1A22] whitespace-nowrap"
                >
                  Manage
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-xs font-semibold text-[#7A5965]">
        <span className="tabular-slashed">
          Page {page} of {totalPages}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-full border border-[#F3DCE3] bg-white px-3.5 py-1.5 text-[#2E1A22] disabled:opacity-50 whitespace-nowrap"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-full border border-[#F3DCE3] bg-white px-3.5 py-1.5 text-[#2E1A22] disabled:opacity-50 whitespace-nowrap"
          >
            Next
          </button>
        </div>
      </div>

      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Manage order ${selectedOrder.trackingCode}`}
          className="fixed inset-0 z-50 flex justify-end"
        >
          <div
            aria-hidden="true"
            onClick={() => setSelectedOrder(null)}
            className="fixed inset-0 bg-[#2E1A22]/40 backdrop-blur-xs"
          />
          <div className="relative z-10 flex h-svh w-full max-w-md flex-col justify-between overflow-y-auto border-l border-[#F3DCE3] bg-[#FFF7F9] p-6 shadow-rose-sheet">
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-[#F3DCE3] pb-4">
                <div>
                  <p className="font-mono text-lg font-bold text-[#2E1A22] tabular-slashed">
                    {selectedOrder.trackingCode}
                  </p>
                  <p className="text-xs font-medium text-[#7A5965] tabular-slashed">
                    {selectedOrder.network} {selectedOrder.bundleVolume} •{" "}
                    {selectedOrder.phoneNumber} • GHS{" "}
                    {selectedOrder.priceGhs.toFixed(2)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Close order actions"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F3DCE3] bg-white text-[#7A5965]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {actionFeedback && (
                <p className="rounded-xl border border-[#D64572]/30 bg-white px-3 py-2 text-xs font-semibold text-[#D64572] tabular-slashed">
                  {actionFeedback}
                </p>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void runRowAction("recheck_paystack")}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#F3DCE3] bg-white px-4 py-2.5 text-xs font-semibold text-[#2E1A22] shadow-rose-card hover:bg-[#FFF0F4] disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#D64572]" />
                  <span>Re-check with Paystack</span>
                </button>

                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void runRowAction("retry_bundle_server")}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-cta-gradient px-4 py-2.5 text-xs font-semibold text-white shadow-rose-button disabled:opacity-60 whitespace-nowrap"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Retry via Bundle Server</span>
                </button>

                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void runRowAction("sync_status")}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#F3DCE3] bg-white px-4 py-2.5 text-xs font-semibold text-[#2E1A22] shadow-rose-card hover:bg-[#FFF0F4] disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#D64572]" />
                  <span>Sync Status</span>
                </button>
              </div>

              {selectedOrder.providerReference && (
                <div className="rounded-2xl border border-[#F3DCE3] bg-white px-4 py-3 text-xs">
                  <span className="font-medium text-[#7A5965]">
                    Bundle Server Ref:{" "}
                  </span>
                  <span className="font-mono font-bold text-[#2E1A22] tabular-slashed">
                    {selectedOrder.providerReference}
                  </span>
                </div>
              )}

              <div className="rounded-2xl border border-[#F3DCE3] bg-white p-4 shadow-rose-card">
                <label
                  htmlFor="admin-order-note"
                  className="block text-xs font-semibold text-[#2E1A22]"
                >
                  Admin Note (optional)
                </label>
                <textarea
                  id="admin-order-note"
                  rows={2}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Reason for manual update or refund..."
                  className="mt-1.5 w-full rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-medium text-[#2E1A22]"
                />
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() =>
                      void runRowAction("update_status", {
                        status: "delivered",
                      })
                    }
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs font-semibold text-[#065F46] whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Mark Delivered</span>
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() =>
                      void runRowAction("update_status", { status: "refunded" })
                    }
                    className="inline-flex items-center justify-center rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#B91C1C] whitespace-nowrap"
                  >
                    Mark Refunded
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}