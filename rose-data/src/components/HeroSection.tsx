"use client";

import { ArrowDownRight, CheckCircle2, ShieldCheck, Sparkles, Wifi } from "lucide-react";

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative flex min-h-svh w-full items-center overflow-x-hidden bg-rose-hero-mesh py-14 sm:py-20"
    >
      {/* Decorative soft radial accents (pointer-events-none, GPU-only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-[#D64572]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-[#F3DCE3]/80 blur-3xl"
      />

      <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left editorial column */}
        <div className="min-w-0 max-w-full lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F3DCE3] bg-white/90 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#D64572] shadow-rose-card">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>INSTANT GHANA DATA DELIVERY</span>
          </div>

          <h1
            id="hero-heading"
            className="mt-6 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-[#2E1A22] sm:text-5xl lg:text-6xl"
          >
            Stay connected,{" "}
            <span className="italic text-[#D64572]">effortlessly</span>{" "}
            every single day.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#7A5965] sm:text-lg">
            Curated MTN, Telecel, and AT data bundles at sweet everyday prices.
            Check out in seconds with MoMo or Paystack and watch your data land
            live.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <a
              href="#bundles"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-rose-cta-gradient px-6 py-3.5 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
            >
              <span>Browse Data Bundles</span>
              <ArrowDownRight className="h-4 w-4 shrink-0" />
            </a>

            <a
              href="#tracker"
              className="inline-flex items-center justify-center rounded-full border border-[#F3DCE3] bg-white/90 px-6 py-3.5 text-sm font-semibold text-[#2E1A22] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#D64572]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
            >
              Track an Order
            </a>
          </div>

          <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-[#F3DCE3] pt-6 sm:max-w-lg">
            <div className="min-w-0">
              <dt className="text-xs font-medium text-[#7A5965]">Networks</dt>
              <dd className="mt-1 font-display text-lg font-semibold text-[#2E1A22]">
                MTN • Telecel • AT
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium text-[#7A5965]">Avg. Speed</dt>
              <dd className="mt-1 font-display text-lg font-semibold text-[#2E1A22] slashed-zero">
                &lt; 60 sec
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-medium text-[#7A5965]">Starting At</dt>
              <dd className="mt-1 font-display text-lg font-semibold text-[#D64572] slashed-zero">
                GHS 6.00
              </dd>
            </div>
          </dl>
        </div>

        {/* Right editorial showcase card */}
        <div className="min-w-0 max-w-full lg:col-span-5">
          <div className="relative rounded-3xl border border-[#F3DCE3] bg-white/95 p-6 shadow-rose-card sm:p-8">
            <div className="flex items-center justify-between gap-3 border-b border-[#F3DCE3] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF0F4] text-[#D64572]">
                  <Wifi className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#2E1A22]">
                    Rose Express Dispatch
                  </p>
                  <p className="text-xs font-medium text-[#7A5965]">
                    Automated Ghana Top-Up
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDEBF0] px-3 py-1 text-xs font-semibold text-[#D64572]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Online
              </span>
            </div>

            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-[#7A5965]">
                    MTN Non-Expiry
                  </p>
                  <p className="font-display text-lg font-semibold text-[#2E1A22]">
                    5 GB Bundle
                  </p>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-[#D64572] shadow-rose-card slashed-zero">
                  GHS 25.00
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-[#7A5965]">
                    Telecel 30-Day
                  </p>
                  <p className="font-display text-lg font-semibold text-[#2E1A22]">
                    12 GB Bundle
                  </p>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-[#D64572] shadow-rose-card slashed-zero">
                  GHS 52.00
                </span>
              </div>
            </div>

            <blockquote className="hanging-quote mt-6 border-l-2 border-[#D64572]/40 pl-4 text-sm italic leading-relaxed text-[#7A5965]">
              “Ordered 5 GB on my lunch break and it arrived before I even
              locked my phone.”
            </blockquote>

            <div className="mt-5 flex items-center gap-2 text-xs font-medium text-[#7A5965]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#D64572]" />
              <span>Every order includes a live RD tracking code.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}