"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  PackageCheck,
  RefreshCw,
  Search,
  Send,
} from "lucide-react";
import {
  NETWORK_META,
  saveRecentOrder,
  type OrderRecord,
  type OrderStep,
} from "@/data/bundles";

interface OrderTrackerSectionProps {
  orders: Record<string, OrderRecord>;
  recentOrders: OrderRecord[];
  activeCode: string;
  onActiveCodeChange: (code: string) => void;
}

const STEPS: { key: OrderStep; label: string; detail: string }[] = [
  { key: "placed", label: "Placed", detail: "Request received" },
  { key: "confirmed", label: "Paid", detail: "Payment verified" },
  { key: "dispatched", label: "Dispatched", detail: "Sent to network" },
  { key: "delivered", label: "Delivered", detail: "Credited to SIM" },
];

const STEP_INDEX: Record<OrderStep, number> = {
  placed: 0,
  confirmed: 1,
  dispatched: 2,
  delivered: 3,
  on_hold: 2,
};

export function OrderTrackerSection({
  orders,
  recentOrders,
  activeCode,
  onActiveCodeChange,
}: OrderTrackerSectionProps) {
  const [inputValue, setInputValue] = useState(activeCode);
  const [prevActiveCode, setPrevActiveCode] = useState(activeCode);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [liveOrders, setLiveOrders] = useState<Record<string, OrderRecord>>({});

  if (activeCode !== prevActiveCode) {
    setPrevActiveCode(activeCode);
    setInputValue(activeCode);
  }

  const normalizedQuery = activeCode.trim().toUpperCase();
  const matchedOrder = normalizedQuery
    ? liveOrders[normalizedQuery] ?? orders[normalizedQuery]
    : undefined;

  const fetchLatestOrder = useCallback(async (code: string) => {
    if (!code) return;
    setIsRefreshing(true);
    try {
      const res = await fetch(`/api/orders?code=${encodeURIComponent(code)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { order?: OrderRecord };
        if (data.order) {
          setLiveOrders((prev) => ({
            ...prev,
            [data.order!.trackingCode.toUpperCase()]: data.order!,
          }));
          saveRecentOrder(data.order);
        }
      }
    } catch {
      // Keep local/mock lookup
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!normalizedQuery) return;
    let active = true;

    const poll = () => {
      fetch(`/api/orders?code=${encodeURIComponent(normalizedQuery)}`, {
        cache: "no-store",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { order?: OrderRecord } | null) => {
          if (!active || !data?.order) return;
          setLiveOrders((prev) => ({
            ...prev,
            [data.order!.trackingCode.toUpperCase()]: data.order!,
          }));
          saveRecentOrder(data.order);
        })
        .catch(() => {});
    };

    poll();
    if (matchedOrder?.status === "delivered") {
      return () => {
        active = false;
      };
    }

    const timer = window.setInterval(poll, 8000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [normalizedQuery, matchedOrder?.status]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = inputValue.trim().toUpperCase();
    onActiveCodeChange(code);
    await fetchLatestOrder(code);
  };

  const handleSampleClick = (code: string) => {
    setInputValue(code);
    onActiveCodeChange(code);
    void fetchLatestOrder(code);
  };

  return (
    <section
      id="tracker"
      aria-labelledby="tracker-heading"
      className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 pb-12 pt-6 sm:px-6 sm:pb-16 sm:pt-8 lg:px-8"
    >
      <div className="rounded-2xl border border-[#FCD34D] bg-gradient-to-b from-[#FFFDF0] via-[#FEF3C7] to-[#FDE68A] p-4 shadow-rose-card transition-colors duration-200 dark:border-[#78350F] dark:from-[#332710] dark:via-[#2A200D] dark:to-[#21180A] sm:rounded-3xl sm:p-7">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* Left search & sample controls */}
          <div className="min-w-0 max-w-full lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--rose-primary)]">
              Live Order Tracker
            </p>
            <h2
              id="tracker-heading"
              className="mt-1.5 font-serif text-2xl font-semibold tracking-tight text-[var(--plum-text)] sm:text-3xl"
            >
              Track your bundle delivery
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--rose-muted)] sm:text-sm">
              Enter your Rose Data tracking code to view real-time dispatch
              progress.
            </p>

            <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--rose-muted)]" />
                <input
                  type="text"
                  aria-label="Tracking code"
                  placeholder="e.g. RD-3842"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="w-full rounded-full border border-[#FCD34D] bg-white/90 py-2.5 pl-10 pr-4 text-sm font-semibold uppercase text-[var(--plum-text)] placeholder:font-normal placeholder:normal-case placeholder:text-[var(--rose-muted)]/70 slashed-zero transition-colors focus:border-[var(--rose-primary)] focus:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] dark:border-[#78350F] dark:bg-[#2A200D] dark:focus:bg-[#332710]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center rounded-full bg-rose-cta-gradient px-4 py-2.5 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
              >
                Track
              </button>
            </form>

            {/* Saved recent real orders */}
            {recentOrders.length > 0 && (
              <div className="mt-3 border-t border-[var(--border-soft)] pt-3">
                <p className="text-xs font-semibold text-[var(--plum-text)]">
                  Your Recent Orders
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {recentOrders.map((order) => {
                    const isSelected = normalizedQuery === order.trackingCode;
                    return (
                      <button
                        key={order.trackingCode}
                        type="button"
                        onClick={() => handleSampleClick(order.trackingCode)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tabular-slashed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap ${
                          isSelected
                            ? "border-[var(--rose-primary)] bg-[var(--surface-rose-soft)] text-[var(--rose-primary)]"
                            : "border-[var(--border-soft)] bg-[var(--bg-blush)] text-[var(--plum-text)] hover:border-[var(--rose-primary)]/50"
                        }`}
                      >
                        <span>{order.trackingCode}</span>
                        <span className="text-[var(--rose-muted)]">
                          • {order.network} {order.bundleVolume}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right status display */}
          <div className="min-w-0 max-w-full lg:col-span-7">
            {matchedOrder ? (
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-blush)] p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-soft)] pb-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-lg font-bold text-[var(--plum-text)] slashed-zero">
                        {matchedOrder.trackingCode}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          NETWORK_META[matchedOrder.network].badgeBg
                        } ${NETWORK_META[matchedOrder.network].badgeText} ${
                          NETWORK_META[matchedOrder.network].badgeBorder
                        }`}
                      >
                        {matchedOrder.network}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[var(--rose-muted)] slashed-zero">
                      Recipient:{" "}
                      {matchedOrder.recipientName
                        ? `${matchedOrder.recipientName} (${matchedOrder.phoneNumber})`
                        : matchedOrder.phoneNumber}{" "}
                      • {matchedOrder.createdAt}
                    </p>
                    {matchedOrder.giftNote && (
                      <p className="hanging-quote mt-2 inline-block rounded-xl bg-[var(--surface-tint)] px-3 py-1 text-xs italic font-medium text-[var(--plum-text)]">
                        &ldquo;{matchedOrder.giftNote}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-sans text-xl font-bold text-[var(--plum-text)] tabular-slashed">
                      {matchedOrder.bundleVolume}
                    </p>
                    <p className="text-xs font-semibold text-[var(--rose-primary)] tabular-slashed">
                      ₵{Number(matchedOrder.priceGhs.toFixed(2))} via{" "}
                      {matchedOrder.paymentMethod}
                    </p>
                  </div>
                </div>

                {/* Connected Progress Stepper */}
                <div className="mt-5">
                  <div className="relative mb-3 hidden h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-soft)] sm:block">
                    <div
                      className="h-full w-full origin-left rounded-full bg-rose-cta-gradient transition-transform duration-300"
                      style={{
                        transform: `scaleX(${(STEP_INDEX[matchedOrder.status] + 1) / STEPS.length})`,
                      }}
                    />
                  </div>

                  <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                    {STEPS.map((step, index) => {
                      const isOnHold = matchedOrder.status === "on_hold";
                      const currentIdx = STEP_INDEX[matchedOrder.status];
                      const isCompleted = index <= currentIdx;
                      const isCurrent = index === currentIdx;
                      const stepLabel =
                        isOnHold && index === 2 ? "On Hold" : step.label;
                      const stepDetail =
                        isOnHold && index === 2
                          ? "Awaiting verification"
                          : step.detail;

                      return (
                        <li
                          key={step.key}
                          className={`relative flex flex-col rounded-xl border p-2.5 transition-colors sm:p-3 ${
                            isCurrent && isOnHold
                              ? "border-[#F59E0B] bg-[#FFFBEB] shadow-rose-card dark:border-[#78350F] dark:bg-[#2E2311]"
                              : isCurrent
                                ? "border-[var(--rose-primary)] bg-[var(--surface-card)] shadow-rose-card"
                                : isCompleted
                                  ? "border-[var(--border-soft)] bg-[var(--surface-card)]/90"
                                  : "border-[var(--border-soft)]/60 bg-[var(--surface-card)]/40 opacity-65"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span
                              className={`flex h-6 w-6 items-center justify-center rounded-full ${
                                isCurrent && isOnHold
                                  ? "bg-[#F59E0B] text-white"
                                  : isCurrent
                                    ? "bg-rose-cta-gradient text-white"
                                    : isCompleted
                                      ? "bg-[var(--surface-rose-soft)] text-[var(--rose-primary)]"
                                      : "bg-[var(--surface-tint)] text-[var(--rose-muted)]"
                              }`}
                            >
                              {isCurrent && isOnHold ? (
                                <AlertTriangle className="h-3.5 w-3.5" />
                              ) : index === 3 ? (
                                <PackageCheck className="h-3.5 w-3.5" />
                              ) : index === 2 ? (
                                <Send className="h-3 w-3" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                            </span>
                            <span className="text-xs font-semibold text-[var(--rose-muted)] slashed-zero">
                              0{index + 1}
                            </span>
                          </div>
                          <p className="mt-2 text-xs font-bold text-[var(--plum-text)]">
                            {stepLabel}
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium leading-snug text-[var(--rose-muted)]">
                            {stepDetail}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div
                    className={`flex items-center gap-1.5 text-xs font-semibold ${
                      matchedOrder.status === "on_hold"
                        ? "text-[#B45309] dark:text-[#FCD34D]"
                        : "text-[var(--rose-primary)]"
                    }`}
                  >
                    {matchedOrder.status === "on_hold" ? (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>
                      {matchedOrder.status === "on_hold"
                        ? "On Hold — Awaiting verification"
                        : matchedOrder.estimatedDelivery}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={isRefreshing}
                    onClick={() => fetchLatestOrder(matchedOrder.trackingCode)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] px-3 py-1 text-xs font-semibold text-[var(--plum-text)] transition-colors hover:bg-[var(--surface-tint)] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
                  >
                    <RefreshCw
                      className={`h-3 w-3 text-[var(--rose-primary)] ${
                        isRefreshing ? "animate-spin" : ""
                      }`}
                    />
                    <span>{isRefreshing ? "Checking..." : "Refresh"}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#F59E0B]/50 bg-[#FFFBEB]/80 px-6 py-12 text-center dark:border-[#78350F] dark:bg-[#2A200D]/80">
                <Search className="h-8 w-8 text-[var(--rose-primary)]/60" />
                <p className="mt-3 font-sans text-lg font-bold text-[var(--plum-text)] tabular-slashed">
                  {normalizedQuery
                    ? `No order found for "${normalizedQuery}"`
                    : "Enter your tracking code to view live status"}
                </p>
                <p className="mt-1.5 max-w-sm text-xs font-medium text-[var(--rose-muted)] slashed-zero">
                  {normalizedQuery
                    ? "Double-check your RD-XXXX tracking code and try again."
                    : "Recent orders placed on Rose Data will appear here automatically."}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}