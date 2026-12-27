"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import {
  NETWORK_META,
  type DataBundle,
  type OrderRecord,
} from "@/data/bundles";

interface CheckoutBottomSheetProps {
  bundle: DataBundle | null;
  onClose: () => void;
  onOrderCreated: (order: OrderRecord) => void;
  onTrackOrder: (trackingCode: string) => void;
}

type PaymentMethod = "MoMo" | "Paystack";

const GHANA_PHONE_REGEX = /^0[235][0-9]{8}$/;

export function CheckoutBottomSheet({
  bundle,
  onClose,
  onOrderCreated,
  onTrackOrder,
}: CheckoutBottomSheetProps) {
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("MoMo");
  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [copied, setCopied] = useState(false);

  const isOpen = bundle !== null;

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const sanitizedPhone = phone.replace(/\D/g, "").slice(0, 10);
  const isPhoneValid = GHANA_PHONE_REGEX.test(sanitizedPhone);
  const showPhoneError = touched && sanitizedPhone.length > 0 && !isPhoneValid;
  const showEmptyError = touched && sanitizedPhone.length === 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!bundle || !isPhoneValid || isSubmitting) return;

    setIsSubmitting(true);
    window.setTimeout(() => {
      const randomNum = Math.floor(3000 + Math.random() * 6999);
      const newOrder: OrderRecord = {
        trackingCode: `RD-${randomNum}`,
        network: bundle.network,
        bundleVolume: bundle.volume,
        priceGhs: bundle.priceGhs,
        phoneNumber: sanitizedPhone,
        paymentMethod,
        status: "confirmed",
        createdAt: "Just now",
        estimatedDelivery: "Arriving in ~45 seconds",
      };
      onOrderCreated(newOrder);
      setConfirmedOrder(newOrder);
      setIsSubmitting(false);
    }, 650);
  };

  const handleCopyCode = async () => {
    if (!confirmedOrder) return;
    try {
      await navigator.clipboard.writeText(confirmedOrder.trackingCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard is unavailable
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!bundle) return null;

  const meta = NETWORK_META[bundle.network];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-sheet-title"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#2E1A22]/40 backdrop-blur-xs transition-opacity duration-200 opacity-100"
      />

      {/* Slide-up sheet / modal */}
      <div className="relative z-10 w-full max-w-lg max-h-[92svh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[#F3DCE3] bg-[#FFF7F9] p-6 shadow-rose-sheet transition-transform duration-300 translate-y-0 sm:p-7">
        {/* Mobile drag handle */}
        <div
          aria-hidden="true"
          className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#F3DCE3] sm:hidden"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeBg} ${meta.badgeText} ${meta.badgeBorder}`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${meta.accentDot}`}
              />
              {meta.fullName}
            </span>
            <h2
              id="checkout-sheet-title"
              className="mt-2 font-display text-2xl font-semibold text-[#2E1A22]"
            >
              {confirmedOrder ? "Order Confirmed" : "Complete Your Order"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#F3DCE3] bg-white text-[#7A5965] transition-colors hover:bg-[#FFF0F4] hover:text-[#2E1A22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Selected Bundle Summary */}
        <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-[#F3DCE3] bg-white p-4 shadow-rose-card">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#7A5965]">
              {bundle.validity} • {bundle.network}
            </p>
            <p className="font-display text-xl font-semibold text-[#2E1A22]">
              {bundle.volume} Data Bundle
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs font-medium text-[#7A5965]">Total</p>
            <p className="font-display text-xl font-semibold text-[#D64572] slashed-zero">
              GHS {bundle.priceGhs.toFixed(2)}
            </p>
          </div>
        </div>

        {confirmedOrder ? (
          /* Confirmation State */
          <div className="mt-6 space-y-5">
            <div className="rounded-2xl border border-[#F3DCE3] bg-white p-5 text-center shadow-rose-card">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FDEBF0] text-[#D64572]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#2E1A22]">
                Payment received via {confirmedOrder.paymentMethod}
              </p>
              <p className="mt-1 text-xs font-medium text-[#7A5965] slashed-zero">
                Delivering {confirmedOrder.bundleVolume} to{" "}
                {confirmedOrder.phoneNumber}
              </p>

              {/* Copyable Tracking Code */}
              <div className="mt-5 rounded-xl border border-dashed border-[#D64572]/40 bg-[#FFF7F9] p-3.5">
                <p className="text-xs font-medium text-[#7A5965]">
                  Your Tracking Code
                </p>
                <div className="mt-2 flex items-center justify-center gap-3">
                  <span className="font-mono text-xl font-bold tracking-wider text-[#2E1A22] slashed-zero">
                    {confirmedOrder.trackingCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-white px-3 py-1.5 text-xs font-semibold text-[#D64572] transition-colors hover:bg-[#FFF0F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => onTrackOrder(confirmedOrder.trackingCode)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-rose-cta-gradient px-5 py-3 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>Track This Order</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-full border border-[#F3DCE3] bg-white px-5 py-3 text-sm font-semibold text-[#2E1A22] transition-colors hover:bg-[#FFF0F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Checkout Form */
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="ghana-phone"
                className="block text-sm font-semibold text-[#2E1A22]"
              >
                Recipient Ghana Phone Number
              </label>
              <p className="mt-0.5 text-xs font-medium text-[#7A5965]">
                Enter the 10-digit number to receive the data bundle.
              </p>
              <div className="relative mt-2">
                <Smartphone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5965]" />
                <input
                  id="ghana-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="0240000000"
                  maxLength={10}
                  value={sanitizedPhone}
                  onChange={(e) => setPhone(e.target.value)}
                  onBlur={() => setTouched(true)}
                  aria-invalid={showPhoneError || showEmptyError}
                  aria-describedby="phone-validation-msg"
                  className={`w-full rounded-2xl border bg-white py-3 pl-10 pr-4 text-base font-medium text-[#2E1A22] placeholder:text-[#7A5965]/50 slashed-zero transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] ${
                    showPhoneError || showEmptyError
                      ? "border-[#B82852]"
                      : "border-[#F3DCE3] focus:border-[#D64572]"
                  }`}
                />
              </div>
              <div id="phone-validation-msg" className="mt-1.5 min-h-[18px]">
                {showEmptyError && (
                  <p className="text-xs font-medium text-[#B82852]">
                    Please enter a 10-digit Ghana mobile number.
                  </p>
                )}
                {showPhoneError && (
                  <p className="text-xs font-medium text-[#B82852] slashed-zero">
                    Must be 10 digits starting with 02, 03, or 05 (e.g.
                    0248192045).
                  </p>
                )}
                {!showPhoneError && !showEmptyError && isPhoneValid && (
                  <p className="text-xs font-medium text-[#D64572]">
                    Valid Ghana number ready for delivery.
                  </p>
                )}
              </div>
            </div>

            {/* Payment Method Selection */}
            <fieldset>
              <legend className="text-sm font-semibold text-[#2E1A22]">
                Payment Method
              </legend>
              <div className="mt-2.5 grid grid-cols-2 gap-3">
                {(
                  [
                    {
                      id: "MoMo" as const,
                      title: "Mobile Money",
                      subtitle: "MTN / Telecel / AT",
                      icon: Smartphone,
                    },
                    {
                      id: "Paystack" as const,
                      title: "Paystack",
                      subtitle: "Card or MoMo",
                      icon: CreditCard,
                    },
                  ] as const
                ).map((method) => {
                  const Icon = method.icon;
                  const selected = paymentMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentMethod(method.id)}
                      aria-pressed={selected}
                      className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] ${
                        selected
                          ? "border-[#D64572] bg-white shadow-rose-card"
                          : "border-[#F3DCE3] bg-white/70 hover:bg-white"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <Icon
                          className={`h-4 w-4 ${
                            selected ? "text-[#D64572]" : "text-[#7A5965]"
                          }`}
                        />
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            selected ? "bg-[#D64572]" : "bg-[#F3DCE3]"
                          }`}
                        />
                      </div>
                      <span className="mt-2 text-sm font-semibold text-[#2E1A22] whitespace-nowrap">
                        {method.title}
                      </span>
                      <span className="text-xs font-medium text-[#7A5965]">
                        {method.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-rose-cta-gradient px-6 py-3.5 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap slashed-zero"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Processing Payment...</span>
                </>
              ) : (
                <span>
                  Pay GHS {bundle.priceGhs.toFixed(2)} via {paymentMethod}
                </span>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}