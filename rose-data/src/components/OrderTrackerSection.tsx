"use client";

import { useState } from "react";
import {
  CheckCircle2,
  PackageCheck,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import {
  NETWORK_META,
  type OrderRecord,
  type OrderStep,
} from "@/data/bundles";

interface OrderTrackerSectionProps {
  orders: Record<string, OrderRecord>;
  activeCode: string;
  onActiveCodeChange: (code: string) => void;
}

const STEPS: { key: OrderStep; label: string; detail: string }[] = [
  { key: "placed", label: "Order Placed", detail: "Bundle request received" },
  {
    key: "confirmed",
    label: "Payment Confirmed",
    detail: "MoMo / Paystack verified",
  },
  {
    key: "dispatched",
    label: "Dispatched",
    detail: "Sent to telecom gateway",
  },
  { key: "delivered", label: "Delivered", detail: "Data credited to SIM" },
];

const STEP_INDEX: Record<OrderStep, number> = {
  placed: 0,
  confirmed: 1,
  dispatched: 2,
  delivered: 3,
};

export function OrderTrackerSection({
  orders,
  activeCode,
  onActiveCodeChange,
}: OrderTrackerSectionProps) {
  const [inputValue, setInputValue] = useState(activeCode);
  const [prevActiveCode, setPrevActiveCode] = useState(activeCode);

  if (activeCode !== prevActiveCode) {
    setPrevActiveCode(activeCode);
    setInputValue(activeCode);
  }

  const normalizedQuery = activeCode.trim().toUpperCase();
  const matchedOrder = normalizedQuery ? orders[normalizedQuery] : undefined;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onActiveCodeChange(inputValue.trim().toUpperCase());
  };

  const handleSampleClick = (code: string) => {
    setInputValue(code);
    onActiveCodeChange(code);
  };

  return (
    <section
      id="tracker"
      aria-labelledby="tracker-heading"
      className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 pb-20 pt-8 sm:px-6 lg:px-8"
    >
      <div className="rounded-3xl border border-[#F3DCE3] bg-white p-6 shadow-rose-card sm:p-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left search & sample controls */}
          <div className="min-w-0 max-w-full lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D64572]">
              Live Order Tracker
            </p>
            <h2
              id="tracker-heading"
              className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#2E1A22]"
            >
              Track your bundle delivery
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#7A5965]">
              Enter your Rose Data tracking code to view real-time dispatch
              progress.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 flex gap-2.5">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5965]" />
                <input
                  type="text"
                  aria-label="Tracking code"
                  placeholder="e.g. RD-1049"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="w-full rounded-full border border-[#F3DCE3] bg-[#FFF7F9] py-3 pl-10 pr-4 text-sm font-semibold uppercase text-[#2E1A22] placeholder:font-normal placeholder:normal-case placeholder:text-[#7A5965]/60 slashed-zero transition-colors focus:border-[#D64572] focus:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center rounded-full bg-rose-cta-gradient px-5 py-3 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
              >
                Track
              </button>
            </form>

            {/* Sample code quick buttons */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#7A5965]">
                Sample codes:
              </span>
              {["RD-1049", "RD-2084"].map((sample) => {
                const isSelected = normalizedQuery === sample;
                return (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => handleSampleClick(sample)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold slashed-zero transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap ${
                      isSelected
                        ? "border-[#D64572] bg-[#FCE7EE] text-[#D64572]"
                        : "border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965] hover:border-[#D64572]/50 hover:text-[#2E1A22]"
                    }`}
                  >
                    {sample}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right status display */}
          <div className="min-w-0 max-w-full lg:col-span-7">
            {matchedOrder ? (
              <div className="rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F3DCE3] pb-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-lg font-bold text-[#2E1A22] slashed-zero">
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
                    <p className="mt-1 text-xs font-medium text-[#7A5965] slashed-zero">
                      Recipient: {matchedOrder.phoneNumber} •{" "}
                      {matchedOrder.createdAt}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-display text-xl font-semibold text-[#2E1A22]">
                      {matchedOrder.bundleVolume}
                    </p>
                    <p className="text-xs font-semibold text-[#D64572] slashed-zero">
                      GHS {matchedOrder.priceGhs.toFixed(2)} via{" "}
                      {matchedOrder.paymentMethod}
                    </p>
                  </div>
                </div>

                {/* Progress Timeline */}
                <ol className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
                  {STEPS.map((step, index) => {
                    const currentIdx = STEP_INDEX[matchedOrder.status];
                    const isCompleted = index <= currentIdx;
                    const isCurrent = index === currentIdx;

                    return (
                      <li
                        key={step.key}
                        className={`relative flex flex-col rounded-2xl border p-3.5 transition-colors ${
                          isCurrent
                            ? "border-[#D64572] bg-white shadow-rose-card"
                            : isCompleted
                              ? "border-[#F3DCE3] bg-white/85"
                              : "border-[#F3DCE3]/70 bg-white/40 opacity-70"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-full ${
                              isCompleted
                                ? "bg-[#FDEBF0] text-[#D64572]"
                                : "bg-[#FFF0F4] text-[#7A5965]"
                            }`}
                          >
                            {index === 3 ? (
                              <PackageCheck className="h-4 w-4" />
                            ) : index === 2 ? (
                              <Send className="h-3.5 w-3.5" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                          </span>
                          <span className="text-xs font-semibold text-[#7A5965] slashed-zero">
                            0{index + 1}
                          </span>
                        </div>
                        <p className="mt-2.5 text-sm font-semibold text-[#2E1A22]">
                          {step.label}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-[#7A5965]">
                          {step.detail}
                        </p>
                      </li>
                    );
                  })}
                </ol>

                <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-[#D64572]">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <span>{matchedOrder.estimatedDelivery}</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#F3DCE3] bg-[#FFF7F9] px-6 py-12 text-center">
                <Search className="h-8 w-8 text-[#D64572]/60" />
                <p className="mt-3 font-display text-xl font-semibold text-[#2E1A22]">
                  No order found for &ldquo;{normalizedQuery || "—"}&rdquo;
                </p>
                <p className="mt-1.5 max-w-sm text-xs font-medium text-[#7A5965] slashed-zero">
                  Double-check your tracking code or try sample codes RD-1049
                  and RD-2084.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}