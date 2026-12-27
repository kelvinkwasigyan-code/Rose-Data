"use client";

import { useState } from "react";
import { Sparkles, Clock, ShoppingBag } from "lucide-react";
import {
  DATA_BUNDLES,
  NETWORK_META,
  type DataBundle,
  type NetworkId,
} from "@/data/bundles";

type FilterOption = "All" | NetworkId;

const FILTER_TABS: { id: FilterOption; label: string }[] = [
  { id: "All", label: "All Networks" },
  { id: "MTN", label: "MTN" },
  { id: "Telecel", label: "Telecel" },
  { id: "AT", label: "AT" },
];

interface BundleGridSectionProps {
  onSelectBundle: (bundle: DataBundle) => void;
}

export function BundleGridSection({ onSelectBundle }: BundleGridSectionProps) {
  const [activeNetwork, setActiveNetwork] = useState<FilterOption>("All");

  const filteredBundles =
    activeNetwork === "All"
      ? DATA_BUNDLES
      : DATA_BUNDLES.filter((b) => b.network === activeNetwork);

  return (
    <section
      id="bundles"
      aria-labelledby="bundles-heading"
      className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
    >
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="min-w-0 max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D64572]">
            Curated Data Plans
          </p>
          <h2
            id="bundles-heading"
            className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#2E1A22] sm:text-4xl"
          >
            Choose your network &amp; bundle
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#7A5965] sm:text-base">
            Transparent GHS pricing with zero hidden charges. Select a package
            below to check out in seconds.
          </p>
        </div>

        {/* Network filter tabs */}
        <div
          role="tablist"
          aria-label="Filter bundles by network"
          className="inline-flex w-full max-w-full flex-wrap items-center gap-2 rounded-2xl border border-[#F3DCE3] bg-white p-1.5 shadow-rose-card sm:w-auto"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = activeNetwork === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveNetwork(tab.id)}
                className={`flex-1 sm:flex-initial rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap ${
                  isActive
                    ? "bg-rose-cta-gradient text-white shadow-rose-button"
                    : "text-[#7A5965] hover:bg-[#FFF0F4] hover:text-[#2E1A22]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive bundle grid */}
      <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredBundles.map((bundle) => {
          const meta = NETWORK_META[bundle.network];
          return (
            <article
              key={bundle.id}
              className="group relative flex min-w-0 max-w-full flex-col justify-between rounded-3xl border border-[#F3DCE3] bg-white p-6 shadow-rose-card transition-transform duration-200 hover:-translate-y-1 hover:shadow-rose-card-hover"
            >
              <div>
                {/* Top row: network badge + validity badge */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${meta.badgeBg} ${meta.badgeText} ${meta.badgeBorder}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${meta.accentDot}`}
                    />
                    {meta.label}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {bundle.popular && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FCE7EE] px-2.5 py-1 text-xs font-semibold text-[#D64572]">
                        <Sparkles className="h-3 w-3" />
                        Popular
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-2.5 py-1 text-xs font-medium text-[#7A5965]">
                      <Clock className="h-3 w-3" />
                      {bundle.validity}
                    </span>
                  </div>
                </div>

                {/* Volume & Tagline */}
                <div className="mt-5">
                  <h3 className="font-display text-3xl font-semibold tracking-tight text-[#2E1A22]">
                    {bundle.volume}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#7A5965]">
                    {bundle.tagline}
                  </p>
                </div>
              </div>

              {/* Price & Buy action */}
              <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#F3DCE3]/80 pt-5">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#7A5965]">Price</p>
                  <p className="font-display text-2xl font-semibold text-[#2E1A22] slashed-zero">
                    GHS {bundle.priceGhs.toFixed(2)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectBundle(bundle)}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-rose-cta-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
                >
                  <ShoppingBag className="h-4 w-4 shrink-0" />
                  <span>Buy Now</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}