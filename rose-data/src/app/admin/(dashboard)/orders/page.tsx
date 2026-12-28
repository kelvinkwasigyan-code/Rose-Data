"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileImage,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Trash2,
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

function downloadOrderReceiptPng(order: AdminOrder) {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 480;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#FFF7F9";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#F3DCE3";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(32, 32, 656, 416, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#D64572";
  ctx.font = "bold 28px Georgia, serif";
  ctx.fillText("Rose Data", 64, 92);

  ctx.fillStyle = "#7A5965";
  ctx.font = "600 14px system-ui, sans-serif";
  ctx.fillText("OFFICIAL ORDER RECEIPT", 64, 120);

  ctx.fillStyle = "#2E1A22";
  ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillText(order.trackingCode, 64, 175);

  ctx.fillStyle = "#D64572";
  ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillText(`GHS ${order.priceGhs.toFixed(2)}`, 510, 175);

  ctx.strokeStyle = "#F3DCE3";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(64, 200);
  ctx.lineTo(656, 200);
  ctx.stroke();

  const rows: [string, string][] = [
    ["Network & Bundle", `${order.network} • ${order.bundleVolume}`],
    ["Recipient Phone", order.phoneNumber],
    ["Status", order.status.toUpperCase()],
    ["Payment", `${order.paymentMethod} (${order.paystackReference})`],
    ["Date", new Date(order.createdAt).toLocaleString()],
  ];

  let y = 242;
  for (const [label, value] of rows) {
    ctx.fillStyle = "#7A5965";
    ctx.font = "600 15px system-ui, sans-serif";
    ctx.fillText(label, 64, y);
    ctx.fillStyle = "#2E1A22";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.fillText(value, 260, y);
    y += 38;
  }

  ctx.fillStyle = "#7A5965";
  ctx.font = "500 12px system-ui, sans-serif";
  ctx.fillText("Rose Data Ghana • Automated Top-Ups 24/7", 64, 422);

  const link = document.createElement("a");
  link.download = `${order.trackingCode}-receipt.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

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
      pageSize: "10",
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
      pageSize: "10",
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

  const runAction = async (
    trackingCode: string,
    action:
      | "recheck_paystack"
      | "retry_bundle_server"
      | "sync_status"
      | "update_status",
    extra?: { status?: AdminOrderStatus; adminNote?: string }
  ) => {
    setActionBusy(true);
    setActionFeedback(null);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingCode,
          action,
          ...extra,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        status?: AdminOrderStatus;
        error?: string;
      };
      if (!res.ok) {
        setActionFeedback(json.error ?? "Action failed.");
        return;
      }
      setActionFeedback(
        `${trackingCode} updated${json.status ? ` → ${json.status}` : ""}.`
      );
      await fetchOrders();
      setSelectedOrder((prev) =>
        prev && prev.trackingCode === trackingCode && json.status
          ? { ...prev, status: json.status }
          : prev
      );
    } finally {
      setActionBusy(false);
    }
  };

  const deleteOrder = async (trackingCode: string) => {
    setActionBusy(true);
    try {
      const res = await fetch(
        `/api/admin/orders?trackingCode=${encodeURIComponent(trackingCode)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setActionFeedback(`Deleted ${trackingCode}.`);
        if (selectedOrder?.trackingCode === trackingCode) {
          setSelectedOrder(null);
        }
        await fetchOrders();
      }
    } finally {
      setActionBusy(false);
    }
  };

  const clearFailed = async () => {
    setActionBusy(true);
    try {
      const res = await fetch("/api/admin/orders?clearFailed=1", {
        method: "DELETE",
      });
      const json = (await res.json()) as { removed?: number };
      if (res.ok) {
        setActionFeedback(`Cleared ${json.removed ?? 0} failed order(s).`);
        await fetchOrders();
      }
    } finally {
      setActionBusy(false);
    }
  };

  const exportCsv = () => {
    const header = [
      "TrackingCode",
      "Network",
      "Bundle",
      "Phone",
      "PriceGHS",
      "WholesaleGHS",
      "PaymentMethod",
      "PaystackRef",
      "ProviderRef",
      "Supplier",
      "Status",
      "CreatedAt",
    ].join(",");

    const rows = allFiltered.map((o) =>
      [
        o.trackingCode,
        o.network,
        o.bundleVolume,
        o.phoneNumber,
        o.priceGhs.toFixed(2),
        o.wholesaleCostGhs.toFixed(2),
        o.paymentMethod,
        o.paystackReference,
        o.providerReference ?? "",
        o.supplier,
        o.status,
        o.createdAt,
      ]
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(",")
    );

    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rose-data-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const statusPillStyle = (s: AdminOrderStatus) => {
    if (s === "delivered")
      return "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]";
    if (s === "failed" || s === "refunded")
      return "border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]";
    if (s === "processing" || s === "paid")
      return "border-[#FCD34D] bg-[#FEF3C7] text-[#92400E]";
    return "border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965]";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D64572]">
            Order Operations
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-[#2E1A22] sm:text-3xl">
            Orders &amp; Bundle Server Dispatch
          </h1>
          <p className="mt-1 text-xs font-medium text-[#7A5965]">
            Tap any phone number to filter customer history. Refunds verify
            upstream delivery first.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void clearFailed()}
            disabled={actionBusy}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#FCA5A5] bg-[#FEE2E2]/60 px-4 py-2 text-xs font-semibold text-[#B91C1C] whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Failed</span>
          </button>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-white px-4 py-2 text-xs font-semibold text-[#2E1A22] shadow-rose-card whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-[#D64572]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {actionFeedback && (
        <div
          role="status"
          className="flex items-center justify-between rounded-2xl border border-[#F3DCE3] bg-white px-4 py-2.5 text-xs font-semibold text-[#2E1A22] shadow-rose-card"
        >
          <span>{actionFeedback}</span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="text-[#7A5965] hover:text-[#2E1A22]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Quick Status Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(["All", ...ORDER_STATUSES] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => {
              setStatus(st);
              setPage(1);
            }}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
              status === st
                ? "bg-rose-cta-gradient text-white shadow-rose-button"
                : "border border-[#F3DCE3] bg-white text-[#7A5965] hover:text-[#2E1A22]"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-3xl border border-[#F3DCE3] bg-white p-4 shadow-rose-card sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5965]" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search RD-XXXX, phone, or Paystack ref"
            className="w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] py-2 pl-9 pr-3 text-xs font-medium text-[#2E1A22] tabular-slashed"
          />
        </div>

        <select
          value={network}
          onChange={(e) => {
            setNetwork(e.target.value as "All" | NetworkId);
            setPage(1);
          }}
          className="rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-semibold text-[#2E1A22]"
        >
          <option value="All">All Networks</option>
          <option value="MTN">MTN</option>
          <option value="Telecel">Telecel</option>
          <option value="AT">AT</option>
        </select>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(1);
          }}
          className="rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-medium text-[#2E1A22] tabular-slashed"
        />

        <input
          type="date"
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(1);
          }}
          className="rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-medium text-[#2E1A22] tabular-slashed"
        />
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-3xl border border-[#F3DCE3] bg-white shadow-rose-card lg:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#F3DCE3] bg-[#FFF7F9] font-semibold uppercase tracking-wider text-[#7A5965]">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Network &amp; Bundle</th>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3DCE3]">
              {orders.map((order) => {
                const netMeta = NETWORK_META[order.network];
                return (
                  <tr key={order.trackingCode} className="hover:bg-[#FFF7F9]/70">
                    <td className="px-4 py-3 font-bold text-[#2E1A22] tabular-slashed">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrder(order);
                          setAdminNote(order.adminNote ?? "");
                        }}
                        className="hover:text-[#D64572] hover:underline"
                      >
                        {order.trackingCode}
                      </button>
                      <p className="text-[11px] font-medium text-[#7A5965]">
                        {order.paystackReference}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        style={{
                          backgroundColor: netMeta.badgeBg,
                          color: netMeta.badgeText,
                          borderColor: netMeta.badgeBorder,
                        }}
                        className="inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                      >
                        {order.network}
                      </span>
                      <span className="ml-2 font-bold text-[#2E1A22] tabular-slashed">
                        {order.bundleVolume}
                      </span>
                      <p className="mt-0.5 text-[11px] font-medium text-[#7A5965]">
                        Bundle Server{" "}
                        {order.paystackReference.startsWith("MANUAL-")
                          ? "• Manual"
                          : ""}
                      </p>
                    </td>

                    <td className="px-4 py-3 tabular-slashed">
                      <button
                        type="button"
                        onClick={() => {
                          setSearch(order.phoneNumber);
                          setPage(1);
                        }}
                        title="Filter orders by this phone number"
                        className="font-semibold text-[#2E1A22] hover:text-[#D64572] hover:underline"
                      >
                        {order.phoneNumber}
                      </button>
                      {order.recipientName && (
                        <p className="text-[11px] font-medium text-[#7A5965]">
                          {order.recipientName}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3 font-bold text-[#2E1A22] tabular-slashed">
                      GHS {order.priceGhs.toFixed(2)}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusPillStyle(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() =>
                            void runAction(
                              order.trackingCode,
                              "retry_bundle_server"
                            )
                          }
                          title="Retry via Bundle Server"
                          className="rounded-full border border-[#F3DCE3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2E1A22] hover:bg-[#FFF0F4] whitespace-nowrap"
                        >
                          ↻ Retry
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() =>
                            void runAction(order.trackingCode, "sync_status")
                          }
                          title="Sync upstream status"
                          className="rounded-full border border-[#F3DCE3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2E1A22] hover:bg-[#FFF0F4] whitespace-nowrap"
                        >
                          ↻ Sync
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() =>
                            void runAction(order.trackingCode, "update_status", {
                              status: "delivered",
                            })
                          }
                          title="Mark delivered"
                          className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#065F46] whitespace-nowrap"
                        >
                          ✓ Done
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() =>
                            void runAction(order.trackingCode, "update_status", {
                              status: "refunded",
                            })
                          }
                          title="Refund (checks upstream delivery first)"
                          className="rounded-full border border-[#FCA5A5] bg-[#FEE2E2]/60 px-2.5 py-1 text-[11px] font-semibold text-[#B91C1C] whitespace-nowrap"
                        >
                          ↩ Refund
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadOrderReceiptPng(order)}
                          title="Download PNG Receipt"
                          className="rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-2.5 py-1 text-[11px] font-semibold text-[#D64572] whitespace-nowrap"
                        >
                          Receipt
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void deleteOrder(order.trackingCode)}
                          title="Delete order"
                          className="rounded-full border border-[#F3DCE3] bg-white px-2 py-1 text-[11px] font-semibold text-[#7A5965] hover:text-[#B91C1C]"
                        >
                          ×
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Order Cards */}
      <div className="space-y-3 lg:hidden">
        {orders.map((order) => (
          <div
            key={order.trackingCode}
            className="rounded-2xl border border-[#F3DCE3] bg-white p-4 shadow-rose-card"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrder(order);
                    setAdminNote(order.adminNote ?? "");
                  }}
                  className="font-sans text-sm font-bold text-[#2E1A22] tabular-slashed"
                >
                  {order.trackingCode} • {order.network} {order.bundleVolume}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearch(order.phoneNumber);
                    setPage(1);
                  }}
                  className="block text-xs font-semibold text-[#D64572] tabular-slashed"
                >
                  {order.phoneNumber}
                </button>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusPillStyle(
                  order.status
                )}`}
              >
                {order.status}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs font-medium text-[#7A5965] tabular-slashed">
              <span>GHS {order.priceGhs.toFixed(2)}</span>
              <span>{order.paymentMethod}</span>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#F3DCE3] pt-3">
              <button
                type="button"
                onClick={() =>
                  void runAction(order.trackingCode, "retry_bundle_server")
                }
                className="rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-1 text-xs font-semibold text-[#2E1A22] whitespace-nowrap"
              >
                ↻ Retry
              </button>
              <button
                type="button"
                onClick={() =>
                  void runAction(order.trackingCode, "sync_status")
                }
                className="rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-1 text-xs font-semibold text-[#2E1A22] whitespace-nowrap"
              >
                ↻ Sync
              </button>
              <button
                type="button"
                onClick={() =>
                  void runAction(order.trackingCode, "update_status", {
                    status: "delivered",
                  })
                }
                className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#065F46] whitespace-nowrap"
              >
                ✓ Done
              </button>
              <button
                type="button"
                onClick={() =>
                  void runAction(order.trackingCode, "update_status", {
                    status: "refunded",
                  })
                }
                className="rounded-full border border-[#FCA5A5] bg-[#FEE2E2]/60 px-3 py-1 text-xs font-semibold text-[#B91C1C] whitespace-nowrap"
              >
                ↩ Refund
              </button>
              <button
                type="button"
                onClick={() => downloadOrderReceiptPng(order)}
                className="rounded-full border border-[#F3DCE3] bg-white px-3 py-1 text-xs font-semibold text-[#D64572] whitespace-nowrap"
              >
                Receipt
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs font-semibold text-[#7A5965] tabular-slashed">
        <span>
          Showing page {page} of {totalPages} ({total} total)
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-full border border-[#F3DCE3] bg-white px-3.5 py-1.5 disabled:opacity-40 whitespace-nowrap"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-full border border-[#F3DCE3] bg-white px-3.5 py-1.5 disabled:opacity-40 whitespace-nowrap"
          >
            Next
          </button>
        </div>
      </div>

      {/* Order Detail Drawer */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Order inspection drawer"
          className="fixed inset-0 z-50 flex justify-end"
        >
          <div
            aria-hidden="true"
            onClick={() => setSelectedOrder(null)}
            className="fixed inset-0 bg-[#2E1A22]/40 backdrop-blur-xs"
          />
          <div className="relative z-10 flex h-svh w-full max-w-md flex-col justify-between overflow-y-auto border-l border-[#F3DCE3] bg-white p-6 shadow-rose-sheet">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#F3DCE3] pb-4">
                <div>
                  <p className="text-xs font-semibold text-[#D64572]">
                    Order Details
                  </p>
                  <h2 className="font-sans text-xl font-bold text-[#2E1A22] tabular-slashed">
                    {selectedOrder.trackingCode}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] p-4 text-xs space-y-1.5 tabular-slashed">
                <p>
                  <span className="font-semibold text-[#7A5965]">Bundle: </span>
                  <span className="font-bold text-[#2E1A22]">
                    {selectedOrder.network} {selectedOrder.bundleVolume}
                  </span>
                </p>
                <p>
                  <span className="font-semibold text-[#7A5965]">Phone: </span>
                  <span className="font-bold text-[#2E1A22]">
                    {selectedOrder.phoneNumber}
                  </span>
                </p>
                <p>
                  <span className="font-semibold text-[#7A5965]">
                    Paystack Ref:{" "}
                  </span>
                  <span className="font-bold text-[#2E1A22]">
                    {selectedOrder.paystackReference}
                  </span>
                </p>
                <p>
                  <span className="font-semibold text-[#7A5965]">
                    Provider Ref:{" "}
                  </span>
                  <span className="font-bold text-[#2E1A22]">
                    {selectedOrder.providerReference ?? "Not dispatched"}
                  </span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2E1A22]">
                  Admin Note
                </label>
                <input
                  type="text"
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Optional note for audit trail"
                  className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2 text-xs font-medium text-[#2E1A22]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() =>
                    void runAction(
                      selectedOrder.trackingCode,
                      "recheck_paystack"
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#F3DCE3] bg-white px-3 py-2 text-xs font-semibold text-[#2E1A22] whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#D64572]" />
                  <span>Check Paystack</span>
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() =>
                    void runAction(
                      selectedOrder.trackingCode,
                      "retry_bundle_server",
                      { adminNote }
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-rose-cta-gradient px-3 py-2 text-xs font-semibold text-white shadow-rose-button whitespace-nowrap"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Retry Dispatch</span>
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() =>
                    void runAction(selectedOrder.trackingCode, "update_status", {
                      status: "delivered",
                      adminNote,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs font-semibold text-[#065F46] whitespace-nowrap"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Mark Delivered</span>
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() =>
                    void runAction(selectedOrder.trackingCode, "update_status", {
                      status: "refunded",
                      adminNote,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#FCA5A5] bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#B91C1C] whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Refund Order</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadOrderReceiptPng(selectedOrder)}
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-semibold text-[#D64572] whitespace-nowrap"
                >
                  <FileImage className="h-3.5 w-3.5" />
                  <span>Download Customer PNG Receipt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
