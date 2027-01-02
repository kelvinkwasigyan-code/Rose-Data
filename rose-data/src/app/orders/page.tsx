"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Gift,
  PackageCheck,
  Search,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react";
import {
  getRecentOrdersServerSnapshot,
  getRecentOrdersSnapshot,
  markAllOrdersSeen,
  NETWORK_META,
  saveRecentOrder,
  type NetworkId,
  type OrderRecord,
} from "@/data/bundles";
import { subscribeRecentOrders } from "@/data/bundles";

type NetworkFilter = "All" | NetworkId;

export default function OrdersPage() {
  const recentOrders = useSyncExternalStore(
    subscribeRecentOrders,
    getRecentOrdersSnapshot,
    getRecentOrdersServerSnapshot
  );

  const [networkFilter, setNetworkFilter] = useState<NetworkFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [apiOrders, setApiOrders] = useState<OrderRecord[]>([]);

  useEffect(() => {
    let active = true;
    const poll = () => {
      const deviceCodes = getRecentOrdersSnapshot()
        .filter(
          (o) =>
            o.status !== "placed" &&
            !["RD-1049", "RD-2084", "RD-2103", "RD-2118"].includes(o.trackingCode)
        )
        .map((o) => o.trackingCode)
        .slice(0, 25);

      if (deviceCodes.length === 0) {
        if (active) setApiOrders([]);
        return;
      }

      fetch(`/api/orders?codes=${encodeURIComponent(deviceCodes.join(","))}`, {
        cache: "no-store",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { orders?: OrderRecord[] } | null) => {
          if (active && Array.isArray(data?.orders)) {
            setApiOrders(data.orders);
            for (const ord of data.orders) {
              saveRecentOrder(ord);
            }
          }
        })
        .catch(() => {});
    };
    poll();
    const timer = window.setInterval(poll, 12000);
    window.addEventListener("focus", poll);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", poll);
    };
  }, []);

  const allOrders = useMemo(() => {
    const byCode = new Map<string, OrderRecord>();
    for (const order of recentOrders) {
      if (
        order.status !== "placed" &&
        !["RD-1049", "RD-2084", "RD-2103", "RD-2118"].includes(order.trackingCode)
      ) {
        byCode.set(order.trackingCode, order);
      }
    }
    for (const order of apiOrders) {
      if (byCode.has(order.trackingCode)) {
        byCode.set(order.trackingCode, order);
      }
    }
    return Array.from(byCode.values());
  }, [apiOrders, recentOrders]);

  useEffect(() => {
    markAllOrdersSeen(allOrders.map((o) => o.trackingCode));
  }, [allOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allOrders.filter((order) => {
      if (networkFilter !== "All" && order.network !== networkFilter) {
        return false;
      }
      if (!q) return true;
      return (
        order.trackingCode.toLowerCase().includes(q) ||
        order.phoneNumber.includes(q) ||
        (order.recipientName?.toLowerCase().includes(q) ?? false) ||
        order.bundleVolume.toLowerCase().includes(q)
      );
    });
  }, [allOrders, networkFilter, searchQuery]);

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Ignore clipboard permission errors
    }
    setCopiedCode(code);
    window.setTimeout(() => {
      setCopiedCode((prev) => (prev === code ? null : prev));
    }, 1800);
  };

  return (
    <div className="min-h-svh w-full overflow-x-clip bg-[var(--bg-blush)] text-[var(--plum-text)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-soft)]/80 bg-white/95 dark:bg-[var(--surface-card)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Image
              src="/rose-logo.png"
              alt=""
              width={44}
              height={44}
              className="h-11 w-11 shrink-0 rounded-xl object-contain"
            />
            <div className="flex items-center gap-2">
              <span className="font-serif text-lg font-semibold text-[var(--plum-text)]">
                Rose Data
              </span>
              <span className="rounded-full bg-[var(--surface-rose-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--rose-primary)]">
                Orders
              </span>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] px-4 py-2 text-xs font-semibold text-[var(--plum-text)] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 shrink-0 text-[var(--rose-primary)]" />
            <span>Back to Storefront</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--rose-primary)]">
              Order History
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-[var(--plum-text)] sm:text-4xl">
              All Placed Orders
            </h1>
            <p className="mt-1.5 text-sm text-[var(--rose-muted)]">
              View every data bundle order placed, copy tracking codes, or
              search by phone number.
            </p>
          </div>

          <Link
            href="/#bundles"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-rose-cta-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span>Buy Another Bundle</span>
          </Link>
        </div>

        {/* Search & Network Filter */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--rose-muted)]" />
            <input
              type="text"
              aria-label="Search orders by tracking code, phone, or name"
              placeholder="Search RD code, phone, or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] py-2.5 pl-10 pr-4 text-sm font-medium text-[var(--plum-text)] placeholder:text-[var(--rose-muted)]/60 tabular-slashed focus:border-[var(--rose-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
            />
          </div>

          <div
            role="tablist"
            aria-label="Filter orders by network"
            className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-1 shadow-rose-card"
          >
            {(["All", "MTN", "Telecel", "AT"] as NetworkFilter[]).map(
              (filter) => {
                const active = networkFilter === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setNetworkFilter(filter)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap ${
                      active
                        ? "bg-rose-cta-gradient text-white shadow-rose-button"
                        : "text-[var(--rose-muted)] hover:bg-[var(--surface-tint)] hover:text-[var(--plum-text)]"
                    }`}
                  >
                    {filter}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* Orders List */}
        {filteredOrders.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredOrders.map((order) => {
              const netMeta = NETWORK_META[order.network];
              const isCopied = copiedCode === order.trackingCode;
              return (
                <article
                  key={order.trackingCode}
                  className="flex min-w-0 max-w-full flex-col justify-between rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-5 shadow-rose-card"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-soft)]/80 pb-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-base font-bold text-[var(--plum-text)] tabular-slashed">
                          {order.trackingCode}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${netMeta.badgeBg} ${netMeta.badgeText} ${netMeta.badgeBorder}`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${netMeta.accentDot}`}
                          />
                          {netMeta.label}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-rose-soft)] px-2.5 py-0.5 text-xs font-semibold capitalize text-[var(--rose-primary)]">
                        <PackageCheck className="h-3.5 w-3.5" />
                        {order.status}
                      </span>
                    </div>

                    <div className="mt-4 flex items-baseline justify-between gap-3">
                      <div>
                        <p className="font-sans text-xl font-bold text-[var(--plum-text)] tabular-slashed">
                          {order.bundleVolume} Bundle
                        </p>
                        <p className="mt-1 text-xs font-medium text-[var(--rose-muted)] tabular-slashed">
                          Recipient:{" "}
                          {order.recipientName
                            ? `${order.recipientName} (${order.phoneNumber})`
                            : order.phoneNumber}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-sans text-lg font-bold text-[var(--rose-primary)] tabular-slashed">
                          GHS {order.priceGhs.toFixed(2)}
                        </p>
                        <p className="text-xs font-medium text-[var(--rose-muted)]">
                          via {order.paymentMethod}
                        </p>
                      </div>
                    </div>

                    {order.giftNote && (
                      <div className="mt-3 flex items-start gap-2 rounded-xl bg-[var(--surface-tint)] px-3 py-2 text-xs font-medium text-[var(--plum-text)]">
                        <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--rose-primary)]" />
                        <span className="hanging-quote italic">
                          &ldquo;{order.giftNote}&rdquo;
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border-soft)]/70 pt-3.5">
                    <span className="text-xs font-medium text-[var(--rose-muted)]">
                      {order.createdAt}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleCopy(order.trackingCode)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-blush)] px-3 py-1.5 text-xs font-semibold text-[var(--rose-primary)] transition-colors hover:bg-[var(--surface-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Code</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-soft)] bg-[var(--surface-card)] px-6 py-14 text-center">
            <ShoppingCart className="h-9 w-9 text-[var(--rose-primary)]/60" />
            <p className="mt-3 font-sans text-lg font-bold text-[var(--plum-text)]">
              {allOrders.length === 0
                ? "No orders placed yet"
                : "No matching orders found"}
            </p>
            <p className="mt-1 text-xs font-medium text-[var(--rose-muted)]">
              {allOrders.length === 0
                ? "Once a data bundle order is placed, it will appear here with its live tracking code."
                : "Try clearing your search or place a new data bundle order."}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}