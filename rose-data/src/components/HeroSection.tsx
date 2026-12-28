"use client";

import { useEffect, useState } from "react";
import { ArrowDownRight, CheckCircle2, ShieldCheck, Wifi } from "lucide-react";

const DISPATCH_SLIDES = [
  {
    items: [
      { network: "MTN Non-Expiry", volume: "5 GB Bundle", price: "GHS 25.00" },
      { network: "Telecel 30-Day", volume: "12 GB Bundle", price: "GHS 52.00" },
    ],
    quote:
      "“Ordered 5 GB on my lunch break and it arrived before I even locked my phone.”",
  },
  {
    items: [
      { network: "AT Non-Expiry", volume: "5 GB Bundle", price: "GHS 21.00" },
      { network: "MTN Non-Expiry", volume: "10 GB Bundle", price: "GHS 46.00" },
    ],
    quote:
      "“Zero fuss with MoMo checkout — my tracking code updated in under a minute.”",
  },
  {
    items: [
      { network: "Telecel 30-Day", volume: "5 GB Bundle", price: "GHS 24.00" },
      { network: "AT Non-Expiry", volume: "15 GB Bundle", price: "GHS 56.00" },
    ],
    quote:
      "“Cleanest way to top up data for my team and family without waiting.”",
  },
];

export function HeroSection() {
  const [slideIndex, setSlideIndex] = useState(0);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setIsFading(true);
      window.setTimeout(() => {
        setSlideIndex((prev) => (prev + 1) % DISPATCH_SLIDES.length);
        setIsFading(false);
      }, 220);
    }, 4500);

    return () => window.clearInterval(interval);
  }, []);

  const handleSelectSlide = (idx: number) => {
    if (idx === slideIndex) return;
    setIsFading(true);
    window.setTimeout(() => {
      setSlideIndex(idx);
      setIsFading(false);
    }, 180);
  };

  const activeSlide = DISPATCH_SLIDES[slideIndex];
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

          <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-[var(--border-soft)] pt-3.5 sm:mt-6 sm:max-w-lg sm:gap-4 sm:pt-4">
            <div className="min-w-0">
              <dt className="text-xs font-medium text-[var(--rose-muted)]">Networks</dt>
              <dd className="mt-1 font-sans text-xs font-bold text-[var(--plum-text)] tabular-slashed sm:text-lg">
                MTN • Telecel • AT
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium text-[var(--rose-muted)]">Avg. Speed</dt>
              <dd className="mt-1 font-sans text-sm font-bold text-[var(--plum-text)] tabular-slashed sm:text-lg">
                &lt; 60 sec
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium text-[var(--rose-muted)]">Starting At</dt>
              <dd className="mt-1 font-sans text-sm font-bold text-[var(--rose-primary)] tabular-slashed sm:text-lg">
                ₵6
              </dd>
            </div>
          </dl>
        </div>

        {/* Right editorial showcase card */}
        <div className="min-w-0 max-w-full lg:col-span-5">
          <div className="animate-rose-float bg-petal-card relative rounded-2xl border border-[var(--border-soft)] p-4 shadow-rose-card transition-shadow duration-300 hover:shadow-rose-card-hover sm:rounded-3xl sm:p-8">
            <div className="flex items-center justify-between gap-2.5 border-b border-[var(--border-soft)] pb-3 sm:gap-3 sm:pb-4">
              <div className="flex items-center gap-2 sm:gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--surface-tint)] text-[var(--rose-primary)] sm:h-10 sm:w-10 sm:rounded-2xl">
                  <Wifi className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[var(--plum-text)] sm:text-sm">
                    Rose Express Dispatch
                  </p>
                  <p className="text-xs font-medium text-[var(--rose-muted)]">
                    Automated Ghana Top-Up
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-rose-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--rose-primary)] sm:gap-1.5 sm:px-3 sm:py-1">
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
              <div className="mt-3.5 space-y-2 sm:mt-5 sm:space-y-3">
                {activeSlide.items.map((item) => (
                  <div
                    key={item.network + item.volume}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-soft)] bg-[var(--bg-blush)] px-3 py-2 sm:rounded-2xl sm:px-4 sm:py-3"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[var(--rose-muted)]">
                        {item.network}
                      </p>
                      <p className="font-sans text-base font-bold text-[var(--plum-text)] tabular-slashed sm:text-lg">
                        {item.volume}
                      </p>
                    </div>
                    <span className="rounded-full bg-[var(--surface-card)] px-2.5 py-0.5 font-sans text-xs font-semibold text-[var(--rose-primary)] shadow-rose-card tabular-slashed sm:px-3 sm:py-1 sm:text-sm">
                      {item.price}
                    </span>
                  </div>
                ))}
              </div>

              <blockquote className="hanging-quote mt-3.5 min-h-[38px] border-l-2 border-[var(--rose-primary)]/40 pl-3 text-xs font-medium italic leading-relaxed text-[var(--rose-muted)] sm:mt-6 sm:min-h-[44px] sm:pl-4 sm:text-sm">
                {activeSlide.quote}
              </blockquote>
            </div>

            <div className="mt-3.5 flex items-center justify-between gap-3 sm:mt-5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--rose-muted)] sm:gap-2">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--rose-primary)] sm:h-4 sm:w-4" />
                <span>Every order includes a live RD tracking code.</span>
              </div>

              <div className="flex items-center gap-1.5" aria-label="Dispatch highlights">
                {DISPATCH_SLIDES.map((_, idx) => (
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