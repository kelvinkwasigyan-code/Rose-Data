import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Terms of Service — Rose Data",
  description: "Terms of Service for purchasing MTN, Telecel, and AT data bundles on Rose Data.",
};

export default function TermsPage() {
  return (
    <div className="min-h-svh w-full overflow-x-clip bg-[var(--bg-blush)] text-[var(--plum-text)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-soft)]/80 bg-white/95 dark:bg-[var(--surface-card)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border-soft)] bg-white p-0.5 shadow-rose-card"
            >
              <Image
                src="/rose-logo.png"
                alt=""
                width={28}
                height={28}
                className="h-full w-full object-contain"
              />
            </span>
            <span className="font-serif text-lg font-semibold text-[var(--plum-text)]">
              Rose Data
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] px-4 py-2 text-xs font-semibold text-[var(--plum-text)] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[var(--rose-primary)]" />
            <span>Back to Storefront</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-6 shadow-rose-card sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--rose-primary)]">
            Legal
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[var(--plum-text)] sm:text-4xl">
            Terms of Service
          </h1>
          <p className="mt-2 text-xs font-medium text-[var(--rose-muted)]">
            Last updated: December 2026
          </p>

          <div className="mt-6 space-y-6 text-sm leading-relaxed text-[var(--rose-muted)]">
            <section>
              <h2 className="font-serif text-lg font-semibold text-[var(--plum-text)]">
                1. Data Bundle Orders &amp; Recipient Accuracy
              </h2>
              <p className="mt-1.5">
                Rose Data delivers prepaid MTN, Telecel, and AT data bundles in
                Ghana. Please verify that your 10-digit recipient phone number
                matches the selected network before confirming payment. Orders
                credited to a valid number provided at checkout cannot be
                reversed once dispatched.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-lg font-semibold text-[var(--plum-text)]">
                2. Payments &amp; Pricing
              </h2>
              <p className="mt-1.5">
                All prices are listed in Ghana Cedis (GHS). Payments are
                processed securely via Paystack (Mobile Money / Card) or your
                Rose Wallet balance. Orders are queued for automated dispatch
                immediately upon payment confirmation.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-lg font-semibold text-[var(--plum-text)]">
                3. Delivery &amp; Failed Transactions
              </h2>
              <p className="mt-1.5">
                Most orders are delivered within 60 seconds, subject to carrier
                network availability. If a verified payment fails to deliver due
                to a carrier or gateway issue, contact support with your{" "}
                <span className="font-semibold text-[var(--plum-text)] tabular-slashed">
                  RD-XXXX
                </span>{" "}
                tracking code for a prompt retry or refund.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-lg font-semibold text-[var(--plum-text)]">
                4. Support Contact
              </h2>
              <p className="mt-1.5 tabular-slashed">
                For order assistance, reach us daily between 07:00 – 23:00 GMT
                at <span className="font-semibold">roseakyaao@gmail.com</span> or{" "}
                <span className="font-semibold">0537929263</span>.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}