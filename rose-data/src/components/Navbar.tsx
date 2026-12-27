"use client";

import { Sparkles } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#F3DCE3]/80 bg-[#FFF7F9]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#"
          className="group flex min-w-0 items-center gap-2.5 rounded-full py-1 pr-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-cta-gradient text-white shadow-rose-button transition-transform duration-200 group-hover:scale-105"
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="truncate font-display text-xl font-semibold tracking-tight text-[#2E1A22]">
            Rose Data
          </span>
        </a>

        <nav aria-label="Primary" className="flex items-center gap-2 sm:gap-5">
          <a
            href="#bundles"
            className="rounded-full px-3 py-1.5 text-sm font-medium text-[#7A5965] transition-colors duration-200 hover:text-[#2E1A22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
          >
            Bundles
          </a>
          <a
            href="#tracker"
            className="rounded-full px-3 py-1.5 text-sm font-medium text-[#7A5965] transition-colors duration-200 hover:text-[#2E1A22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
          >
            Track Order
          </a>
          <a
            href="#bundles"
            className="hidden sm:inline-flex items-center justify-center rounded-full bg-rose-cta-gradient px-4 py-2 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
          >
            Shop Bundles
          </a>
        </nav>
      </div>
    </header>
  );
}