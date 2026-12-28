import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Privacy Policy — Rose Data",
  description: "How Rose Data collects, uses, and protects your order and phone number information.",
};

export default function PrivacyPage() {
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
            Privacy Policy
          </h1>
          <p className="mt-2 text-xs font-medium text-[var(--rose-muted)]">
            Last updated: December 2026
          </p>

          <div className="mt-6 space-y-6 text-sm leading-relaxed text-[var(--rose-muted)]">
            <section>
              <h2 className="font-serif text-lg font-semibold text-[var(--plum-text)]">
                1. Information We Collect
              </h2>
              <p className="mt-1.5">
                When you purchase a data bundle, we collect only the details
                needed to fulfill your order: the recipient Ghana phone number,
                selected network and bundle, payment reference, and optional
                gift recipient name or note.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-lg font-semibold text-[var(--plum-text)]">
                2. How We Use Your Data
              </h2>
              <p className="mt-1.5">
                Your phone number and order metadata are used strictly to
                process payment via Paystack, dispatch the data bundle through
                our telecom fulfillment partner, and display live tracking
                status via your{" "}
                <span className="font-semibold text-[var(--plum-text)] tabular-slashed">
                  RD-XXXX
                </span>{" "}
                code. We never sell or share customer phone numbers for
                marketing.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-lg font-semibold text-[var(--plum-text)]">
                3. Browser Storage &amp; Order History
              </h2>
              <p className="mt-1.5">
                Rose Data stores recent tracking codes and preferences in your
                browser&apos;s localStorage so returning visitors can view their
                recent orders without creating an account. You can clear this
                data anytime through your browser settings.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-lg font-semibold text-[var(--plum-text)]">
                4. Contact Us
              </h2>
              <p className="mt-1.5">
                Questions about your data or privacy? Email{" "}
                <span className="font-semibold text-[var(--plum-text)]">
                  roseakyaao@gmail.com
                </span>
                .
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}