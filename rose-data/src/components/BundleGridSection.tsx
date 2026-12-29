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

function parseVolumeGb(volume: string): number {
  const gb = volume.match(/(\d+(?:\.\d+)?)\s*GB/i);
  if (gb) return Number(gb[1]);
  const mb = volume.match(/(\d+(?:\.\d+)?)\s*MB/i);
  if (mb) return Number(mb[1]) / 1024;
  return 0;
}

export function BundleGridSection({
  bundles,
  networkStatuses,
  onSelectBundle,
}: BundleGridSectionProps) {
  const [activeNetwork, setActiveNetwork] = useState<NetworkId>("MTN");

  const filteredBundles = bundles
    .filter((b) => b.network === activeNetwork)
    .sort((a, b) => parseVolumeGb(a.volume) - parseVolumeGb(b.volume));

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
          className="grid w-full max-w-full grid-cols-3 gap-1.5 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-blush)] p-1.5 shadow-rose-card sm:inline-flex sm:w-auto sm:items-center sm:gap-2"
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

      {/* Bundle Server-style Live Delivery Status Banner for Active Network */}
      {(() => {
        const activeStatus =
          filteredBundles.length === 0
            ? "Paused"
            : networkStatuses[activeNetwork];
        const statusMeta = NETWORK_STATUS_META[activeStatus];
        const deliveryCopy =
          activeStatus === "Paused"
            ? `${activeNetwork} packages are temporarily paused`
            : activeStatus === "Fast"
              ? "Arrives in under 10 mins"
              : activeStatus === "Normal"
                ? "Arrives in 10–20 mins"
                : "Arrives in 20–45 mins";

        return (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-blush)] px-4 py-3 shadow-rose-card">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${statusMeta.pillClass}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`}
                />
                <span>
                  {activeNetwork} • {statusMeta.label}
                </span>
              </span>
              <p className="text-xs font-semibold text-[var(--plum-text)] sm:text-sm">
                {deliveryCopy}
              </p>
            </div>

            <a
              href="#tracker"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--rose-primary)] hover:underline whitespace-nowrap"
            >
              <Activity className="h-3.5 w-3.5" />
              <span>Track Live Order →</span>
            </a>
          </div>
        );
      })()}

      {/* Responsive bundle grid (2 per row on mobile, 3 on desktop) */}
      {filteredBundles.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-blush)] p-8 text-center shadow-rose-card">
          <p className="text-sm font-bold text-[var(--plum-text)]">
            No {activeNetwork} bundles are active right now
          </p>
          <p className="mt-1 text-xs font-medium text-[var(--rose-muted)]">
            Bundle Server currently has {activeNetwork} packages paused. Switch
            to Telecel or AT above to purchase immediately.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {filteredBundles.map((bundle) => {
            const meta = NETWORK_META[bundle.network];
            return (
              <article
                key={bundle.id}
                role="button"
                tabIndex={0}
                aria-label={`Buy ${bundle.network} ${bundle.volume} bundle for GHS ${bundle.priceGhs.toFixed(2)}`}
                onClick={() => onSelectBundle(bundle)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectBundle(bundle);
                  }
                }}
                className={`group relative flex min-w-0 max-w-full cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-3 shadow-rose-card transition-transform duration-200 hover:-translate-y-1 hover:shadow-rose-card-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] sm:p-5 ${meta.cardSurface} ${meta.cardBorder}`}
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
                  <div className="mt-2.5 min-w-0 sm:mt-3">
                    <h3 className="font-sans text-lg font-bold tracking-tight text-[var(--plum-text)] tabular-slashed break-words sm:text-2xl">
                      {bundle.volume}
                    </h3>
                    <p className="mt-1 line-clamp-2 break-words text-xs font-medium leading-snug text-[var(--rose-muted)]">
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
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectBundle(bundle);
                    }}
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
      )}
      </div>
    </section>
  );
}