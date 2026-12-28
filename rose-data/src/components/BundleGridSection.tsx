"use client";

import { useState } from "react";
import { Activity, Clock, ShoppingBag } from "lucide-react";
import {
  NETWORK_META,
  NETWORK_STATUS_META,
  type DataBundle,
  type NetworkId,
  type NetworkStatusMap,
} from "@/data/bundles";

const FILTER_TABS: { id: NetworkId; label: string }[] = [
  { id: "MTN", label: "MTN" },
  { id: "Telecel", label: "Telecel" },
  { id: "AT", label: "AT" },
];

interface BundleGridSectionProps {
  bundles: DataBundle[];
  networkStatuses: NetworkStatusMap;
  onSelectBundle: (bundle: DataBundle) => void;
}

export function BundleGridSection({
  bundles,
  networkStatuses,
  onSelectBundle,
}: BundleGridSectionProps) {
  const [activeNetwork, setActiveNetwork] = useState<NetworkId>("MTN");

  const filteredBundles = bundles.filter(
    (b) => b.network === activeNetwork
  );

  return (
    <section
      id="bundles"
      aria-labelledby="bundles-heading"
      className="relative z-10 w-full scroll-mt-20 border-y border-[var(--border-soft)]/70 bg-white dark:bg-[var(--bg-section-alt)] transition-colors duration-200"
    >
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-12 lg:px-8">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="min-w-0 max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--rose-primary)]">
            Curated Data Plans
          </p>
          <h2
            id="bundles-heading"
            className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[var(--plum-text)] sm:text-4xl"
          >
            Choose your network &amp; bundle
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--rose-muted)] sm:text-base">
            Transparent GHS pricing with zero hidden charges. Select a package
            below to check out in seconds.
          </p>
        </div>

        {/* Network filter tabs */}
        <div
          role="tablist"
          aria-label="Filter bundles by network"
          className="inline-flex w-full max-w-full flex-wrap items-center gap-2 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-blush)] p-1.5 shadow-rose-card sm:w-auto"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = activeNetwork === tab.id;
            const tabMeta = NETWORK_META[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveNetwork(tab.id)}
                className={`flex-1 sm:flex-initial rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap ${
                  isActive
                    ? tabMeta.ctaButton
                    : "text-[var(--rose-muted)] hover:bg-[var(--surface-tint)] hover:text-[var(--plum-text)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Delivery Time Bar */}
      <div className="mt-5 flex flex-col gap-2.5 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-blush)] p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 shrink-0 text-[var(--rose-primary)]" />
            <div>
              <span className="text-xs font-semibold text-[var(--plum-text)]">
                Live Delivery Time
              </span>
              <span className="hidden text-xs font-medium text-[var(--rose-muted)] md:inline">
                {" "}
                • Est. SIM credit speed
              </span>
            </div>
          </div>

          <a
            href="#tracker"
            className="text-xs font-semibold text-[var(--rose-primary)] hover:underline sm:hidden whitespace-nowrap"
          >
            Track Order →
          </a>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-2.5">
          {(["MTN", "Telecel", "AT"] as NetworkId[]).map((net) => {
            const status = networkStatuses[net];
            const statusMeta = NETWORK_STATUS_META[status];
            const isSelected = activeNetwork === net;

            return (
              <button
                key={net}
                type="button"
                onClick={() => setActiveNetwork(net)}
                className={`flex min-w-0 flex-col items-start gap-1 rounded-xl border px-2.5 py-2 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:px-3 sm:py-1.5 ${
                  isSelected
                    ? "border-[var(--rose-primary)]/50 bg-[var(--surface-card)] shadow-rose-card"
                    : "border-[var(--border-soft)] bg-[var(--surface-card)]/65 hover:bg-[var(--surface-card)]"
                }`}
              >
                <span className="text-xs font-bold text-[var(--plum-text)]">
                  {net}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[11px] font-semibold leading-none tabular-slashed whitespace-nowrap ${statusMeta.pillClass}`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusMeta.dotClass}`}
                  />
                  <span>
                    <span className="hidden sm:inline">
                      {statusMeta.label} •{" "}
                    </span>
                    {statusMeta.eta}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive bundle grid (2 per row on mobile, 3 on desktop) */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {filteredBundles.map((bundle) => {
          const meta = NETWORK_META[bundle.network];
          return (
            <article
              key={bundle.id}
              className={`group relative flex min-w-0 max-w-full flex-col justify-between rounded-2xl border p-3 shadow-rose-card transition-transform duration-200 hover:-translate-y-1 hover:shadow-rose-card-hover sm:p-5 ${meta.cardSurface} ${meta.cardBorder}`}
            >
              <div>
                {/* Top row: network badge + validity badge */}
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold sm:gap-1.5 sm:px-2.5 ${meta.badgeBg} ${meta.badgeText} ${meta.badgeBorder}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${meta.accentDot}`}
                    />
                    {meta.label}
                  </span>

                  <div className="flex items-center gap-1">
                    {bundle.popular && (
                      <span className="hidden sm:inline-flex items-center rounded-full bg-[var(--surface-rose-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--rose-primary)]">
                        Popular
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] bg-[var(--bg-blush)] px-2 py-0.5 text-xs font-medium text-[var(--rose-muted)]">
                      <Clock className="hidden h-3 w-3 sm:inline" />
                      {bundle.validity}
                    </span>
                  </div>
                </div>

                {/* Volume & Tagline */}
                <div className="mt-2.5 sm:mt-3">
                  <h3 className="font-sans text-lg font-bold tracking-tight text-[var(--plum-text)] tabular-slashed sm:text-2xl">
                    {bundle.volume}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs font-medium leading-snug text-[var(--rose-muted)]">
                    {bundle.tagline}
                  </p>
                </div>
              </div>

              {/* Price & Buy action */}
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-soft)]/80 pt-2.5 sm:mt-4 sm:gap-3 sm:pt-3.5">
                <div className="min-w-0">
                  <p className="hidden text-xs font-medium text-[var(--rose-muted)] sm:block">
                    Price
                  </p>
                  <p className="font-sans text-sm font-bold text-[var(--plum-text)] tabular-slashed sm:text-xl">
                    ₵{Number(bundle.priceGhs.toFixed(2))}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectBundle(bundle)}
                  className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap sm:gap-1.5 sm:px-4 sm:py-2 sm:text-sm ${meta.ctaButton}`}
                >
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span>
                    Buy<span className="hidden sm:inline"> Now</span>
                  </span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
      </div>
    </section>
  );
}