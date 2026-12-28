"use client";

import Image from "next/image";
import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border-soft)] bg-white dark:bg-[var(--surface-card)] transition-colors duration-200">
      <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Brand summary */}
          <div className="col-span-2 min-w-0 lg:col-span-5">
            <a
              href="#"
              className="inline-flex items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
            >
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border-soft)] bg-white p-0.5 shadow-rose-card"
              >
                <Image
                  src="/rose-logo.png"
                  alt=""
                  width={24}
                  height={24}
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="font-serif text-lg font-semibold tracking-tight text-[var(--plum-text)] sm:text-xl">
                Rose Data
              </span>
            </a>

            <p className="mt-2 max-w-sm text-xs font-medium leading-relaxed text-[var(--rose-muted)]">
              Curated MTN, Telecel &amp; AT data bundles in Ghana. Instant
              checkout via MoMo or Paystack with live order tracking.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {["MTN", "Telecel", "AT", "MoMo", "Paystack"].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[var(--border-soft)] bg-[var(--bg-blush)] px-2.5 py-0.5 text-xs font-semibold text-[var(--plum-text)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="col-span-1 min-w-0 lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--rose-primary)]">
              Storefront
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs font-medium text-[var(--rose-muted)] sm:text-sm">
              <li>
                <a
                  href="#bundles"
                  className="transition-colors hover:text-[var(--plum-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                >
                  Browse Bundles
                </a>
              </li>
              <li>
                <a
                  href="#tracker"
                  className="transition-colors hover:text-[var(--plum-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                >
                  Track an Order
                </a>
              </li>
              <li>
                <Link
                  href="/orders"
                  className="transition-colors hover:text-[var(--plum-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                >
                  All Placed Orders
                </Link>
              </li>
            </ul>
          </div>

          {/* Support & Contact */}
          <div className="col-span-1 min-w-0 lg:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--rose-primary)]">
              Support &amp; Info
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs font-medium text-[var(--rose-muted)] sm:text-sm">
              <li className="flex items-start gap-1.5 tabular-slashed sm:items-center sm:gap-2">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--rose-primary)] sm:mt-0 sm:h-4 sm:w-4" />
                <span>07:00 – 23:00 GMT</span>
              </li>
              <li className="flex items-start gap-1.5 tabular-slashed sm:items-center sm:gap-2">
                <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--rose-primary)] sm:mt-0 sm:h-4 sm:w-4" />
                <a
                  href="tel:+233537929263"
                  className="hover:text-[var(--plum-text)]"
                >
                  0537929263
                </a>
              </li>
              <li className="flex items-start gap-1.5 sm:items-center sm:gap-2">
                <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--rose-primary)] sm:mt-0 sm:h-4 sm:w-4" />
                <a
                  href="mailto:roseakyaao@gmail.com"
                  className="truncate hover:text-[var(--plum-text)]"
                >
                  roseakyaao@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-1.5 sm:items-center sm:gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--rose-primary)] sm:mt-0 sm:h-4 sm:w-4" />
                <span>Accra, Ghana</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-[var(--border-soft)] pt-4 text-center text-xs font-medium text-[var(--rose-muted)] sm:flex-row sm:text-left">
          <p className="tabular-slashed">
            &copy; 2026 Rose Data Ghana. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link
              href="/terms"
              className="transition-colors hover:text-[var(--plum-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
            >
              Terms
            </Link>
            <Link
              href="/privacy"
              className="transition-colors hover:text-[var(--plum-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
            >
              Privacy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}