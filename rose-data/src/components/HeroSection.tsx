"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, CheckCircle2, ShieldCheck, Wifi } from "lucide-react";
import type { DataBundle } from "@/data/bundles";

const FALLBACK_QUOTES = [
  "“Ordered 5 GB on my lunch break and it arrived before I even locked my phone.”",
  "“Zero fuss with MoMo checkout — my tracking code updated in under a minute.”",
  "“Cleanest way to top up data for my team and family without waiting.”",
];

const DEFAULT_SLIDES = [
  {
    items: [
      { network: "MTN Non-Expiry", volume: "5 GB Bundle", price: "GHS 25.00" },
      { network: "Telecel 30-Day", volume: "12 GB Bundle", price: "GHS 52.00" },
    ],
    quote: FALLBACK_QUOTES[0],
  },
];

export function HeroSection({ bundles = [] }: { bundles?: DataBundle[] }) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [isFading, setIsFading] = useState(false);

  const slides = useMemo(() => {
    if (bundles.length < 2) return DEFAULT_SLIDES;
    const featured = bundles.filter((b) => b.popular).concat(bundles);
    const unique: DataBundle[] = [];
    const seen = new Set<string>();
    for (const b of featured) {
      if (!seen.has(b.id)) {
        seen.add(b.id);
        unique.push(b);
      }
      if (unique.length >= 6) break;
    }

    const built = [];
    for (let i = 0; i < unique.length; i += 2) {
      const pair = unique.slice(i, i + 2);
      if (pair.length === 0) continue;
      built.push({
        items: pair.map((b) => ({
          network: `${b.network} ${b.validity}`,
          volume: `${b.volume} Bundle`,
          price: `GHS ${b.priceGhs.toFixed(2)}`,
        })),
        quote: FALLBACK_QUOTES[(i / 2) % FALLBACK_QUOTES.length],
      });
    }
    return built.length > 0 ? built : DEFAULT_SLIDES;
  }, [bundles]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setIsFading(true);
      window.setTimeout(() => {
        setSlideIndex((prev) => (prev + 1) % slides.length);
        setIsFading(false);
      }, 220);
    }, 4500);

    return () => window.clearInterval(interval);
  }, [slides.length]);

  const handleSelectSlide = (idx: number) => {
    if (idx === slideIndex) return;
    setIsFading(true);
    window.setTimeout(() => {
      setSlideIndex(idx);
      setIsFading(false);
    }, 180);
  };

  const activeSlide = slides[slideIndex % slides.length];
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative flex min-h-[70svh] w-full items-center overflow-hidden bg-rose-hero-mesh py-5 sm:min-h-[74svh] sm:py-10 lg:py-10"
    >
      {/* Decorative soft radial accents & warm corner sun (pointer-events-none, GPU-only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -left-16 h-64 w-64 rounded-full bg-[#FFE28A]/55 blur-3xl dark:bg-[#FFC866]/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-4 left-6 h-24 w-24 rounded-full bg-[#FFF0B3]/80 blur-xl dark:bg-[#FFD685]/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-[#D64572]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-[#F3DCE3]/80 blur-3xl"
      />

      <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-5 px-4 sm:gap-10 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left editorial column */}
        <div className="min-w-0 max-w-full lg:col-span-7">
          <h1
            id="hero-heading"
            className="font-serif text-[1.95rem] font-semibold leading-[1.15] tracking-tight text-[var(--plum-text)] sm:text-5xl sm:leading-[1.12] lg:text-[3.1rem] xl:text-[3.4rem] text-balance"
          >
            Stay connected,{" "}
            <span className="italic text-[var(--rose-primary)]">effortlessly</span>{" "}
            every single day.
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--rose-muted)] sm:mt-5 sm:text-lg">
            Curated MTN, Telecel, and AT data bundles at sweet everyday prices.
            Check out in seconds with MoMo or Paystack and watch your data land
            live.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-3.5">
            <a
              href="#bundles"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-rose-cta-gradient px-3.5 py-3 text-xs font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap sm:gap-2 sm:px-6 sm:py-3.5 sm:text-sm"
            >
              <span>Browse Bundles</span>
              <ArrowDownRight className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            </a>

            <a
              href="#tracker"
              className="inline-flex items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)]/90 px-3.5 py-3 text-xs font-semibold text-[var(--plum-text)] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 hover:border-[var(--rose-primary)]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap sm:px-6 sm:py-3.5 sm:text-sm"
            >
              Track an Order
            </a>
          </div>
        </div>

        {/* Right editorial showcase card */}
        <div className="min-w-0 max-w-full lg:col-span-5">
          <div className="animate-rose-float bg-petal-card relative rounded-2xl border border-[var(--border-soft)] p-3 shadow-rose-card transition-shadow duration-300 hover:shadow-rose-card-hover sm:rounded-3xl sm:p-8">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-soft)] pb-2.5 sm:gap-3 sm:pb-4">
              <div className="flex items-center gap-2 sm:gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--surface-tint)] text-[var(--rose-primary)] sm:h-10 sm:w-10 sm:rounded-2xl">
                  <Wifi className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[var(--plum-text)] sm:text-sm">
                    Rose Express Dispatch
                  </p>
                  <p className="hidden text-xs font-medium text-[var(--rose-muted)] sm:block">
                    Automated Ghana Top-Up
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-rose-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--rose-primary)] sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs">
                <CheckCircle2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                Online
              </span>
            </div>

            {/* Group-level GPU fade transition for rotating dispatch highlights */}
            <div
              className={`transition-all duration-300 ${
                isFading
                  ? "opacity-0 translate-y-1"
                  : "opacity-100 translate-y-0"
              }`}
            >
              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:mt-5 sm:grid-cols-1 sm:gap-3">
                {activeSlide.items.map((item) => (
                  <div
                    key={item.network + item.volume}
                    className="flex flex-col justify-between gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-blush)] px-2.5 py-2 sm:flex-row sm:items-center sm:rounded-2xl sm:px-4 sm:py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-[var(--rose-muted)] sm:text-xs">
                        {item.network}
                      </p>
                      <p className="truncate font-sans text-sm font-bold text-[var(--plum-text)] tabular-slashed sm:text-lg">
                        {item.volume}
                      </p>
                    </div>
                    <span className="w-fit rounded-full bg-[var(--surface-card)] px-2 py-0.5 font-sans text-[11px] font-semibold text-[var(--rose-primary)] shadow-rose-card tabular-slashed sm:px-3 sm:py-1 sm:text-sm">
                      {item.price}
                    </span>
                  </div>
                ))}
              </div>

              <blockquote className="hanging-quote mt-2.5 line-clamp-2 border-l-2 border-[var(--rose-primary)]/40 pl-2.5 text-[11px] font-medium italic leading-snug text-[var(--rose-muted)] sm:mt-6 sm:line-clamp-none sm:min-h-[44px] sm:pl-4 sm:text-sm sm:leading-relaxed">
                {activeSlide.quote}
              </blockquote>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 sm:mt-5 sm:gap-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--rose-muted)] sm:gap-2 sm:text-xs">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--rose-primary)] sm:h-4 sm:w-4" />
                <span>Live RD tracking included.</span>
              </div>

              <div className="flex items-center gap-1.5" aria-label="Dispatch highlights">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Show dispatch highlight ${idx + 1}`}
                    aria-pressed={idx === slideIndex}
                    onClick={() => handleSelectSlide(idx)}
                    className={`h-2 w-2 rounded-full transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] ${
                      idx === slideIndex
                        ? "scale-125 bg-[var(--rose-primary)]"
                        : "bg-[var(--border-soft)] hover:bg-[var(--rose-primary)]/50"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}