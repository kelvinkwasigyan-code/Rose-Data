"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Gift,
  Loader2,
  Smartphone,
  X,
} from "lucide-react";
import {
  detectGhanaNetwork,
  NETWORK_META,
  NETWORK_PREFIXES,
  NETWORK_STATUS_META,
  type DataBundle,
  type NetworkSpeedStatus,
  type OrderRecord,
} from "@/data/bundles";

interface CheckoutBottomSheetProps {
  bundle: DataBundle | null;
  networkStatus: NetworkSpeedStatus;
  onClose: () => void;
  onOrderCreated: (order: OrderRecord) => void;
  onTrackOrder: (trackingCode: string) => void;
}

type PaymentMethod = "MoMo" | "Paystack";

const GHANA_PHONE_REGEX = /^0[235][0-9]{8}$/;

const ROSE_GIFT_NOTES = [
  "Stay connected, my love",
  "A little data treat for you",
  "Sending you warm rose vibes",
];

export function CheckoutBottomSheet({
  bundle,
  networkStatus,
  onClose,
  onOrderCreated,
  onTrackOrder,
}: CheckoutBottomSheetProps) {
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("MoMo");
  const [isGift, setIsGift] = useState(false);
  const [recipientName, setRecipientName] = useState("");
  const [giftNote, setGiftNote] = useState("");
  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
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
  const detectedNetwork = detectGhanaNetwork(sanitizedPhone);
  const isFormatValid = GHANA_PHONE_REGEX.test(sanitizedPhone);
  const isNetworkMismatch =
    bundle !== null &&
    detectedNetwork !== null &&
    detectedNetwork !== bundle.network;
  const isUnknownPrefix =
    sanitizedPhone.length >= 3 && detectedNetwork === null;
  const isPhoneValid = isFormatValid && !isNetworkMismatch && !isUnknownPrefix;

  const showEmptyError = touched && sanitizedPhone.length === 0;
  const showFormatError =
    touched &&
    sanitizedPhone.length > 0 &&
    !isFormatValid &&
    !isNetworkMismatch &&
    !isUnknownPrefix;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setSubmitError(null);
    if (!bundle || !isPhoneValid || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          network: bundle.network,
          bundle_id: bundle.id,
          recipient_phone: sanitizedPhone,
          payment_method: paymentMethod,
          ...(isGift && recipientName.trim()
            ? { recipient_name: recipientName.trim() }
            : {}),
          ...(isGift && giftNote.trim()
            ? { gift_note: giftNote.trim() }
            : {}),
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        authorization_url?: string | null;
        order?: OrderRecord;
      };

      if (!response.ok || !data.order) {
        setSubmitError(data.error ?? "Unable to initialize checkout.");
        setIsSubmitting(false);
        return;
      }

      onOrderCreated(data.order);

      if (data.authorization_url) {
        window.location.assign(data.authorization_url);
        return;
      }

      setConfirmedOrder(data.order);
      setIsSubmitting(false);
    } catch {
      setSubmitError("Network error while connecting to checkout.");
      setIsSubmitting(false);
    }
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
  const statusMeta = NETWORK_STATUS_META[networkStatus];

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
      <div className="relative z-10 w-full max-w-md max-h-[92svh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[var(--border-soft)] bg-[var(--bg-blush)] p-4 shadow-rose-sheet transition-transform duration-300 translate-y-0 sm:p-5">
        {/* Mobile drag handle */}
        <div
          aria-hidden="true"
          className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-[var(--border-soft)] sm:hidden"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeBg} ${meta.badgeText} ${meta.badgeBorder}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${meta.accentDot}`}
                />
                {meta.fullName}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.pillClass}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                />
                {statusMeta.label}
              </span>
            </div>
            <h2
              id="checkout-sheet-title"
              className="mt-1.5 font-serif text-xl font-semibold text-[var(--plum-text)] sm:text-2xl"
            >
              {confirmedOrder ? "Order Confirmed" : "Complete Your Order"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] text-[var(--rose-muted)] transition-colors hover:bg-[var(--surface-tint)] hover:text-[var(--plum-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Selected Bundle Summary */}
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-3 shadow-rose-card">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--rose-muted)]">
              {bundle.validity} • {bundle.network}
            </p>
            <p className="font-sans text-base font-bold text-[var(--plum-text)] tabular-slashed sm:text-lg">
              {bundle.volume} Data Bundle
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs font-medium text-[var(--rose-muted)]">Total</p>
            <p className="font-sans text-base font-bold text-[var(--rose-primary)] tabular-slashed sm:text-lg">
              GHS {bundle.priceGhs.toFixed(2)}
            </p>
          </div>
        </div>

        {confirmedOrder ? (
          /* Confirmation State */
          <div className="mt-6 space-y-5">
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-5 text-center shadow-rose-card">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-rose-soft)] text-[var(--rose-primary)]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[var(--plum-text)]">
                Payment received via {confirmedOrder.paymentMethod}
              </p>
              <p className="mt-1 text-xs font-medium text-[var(--rose-muted)] slashed-zero">
                Delivering {confirmedOrder.bundleVolume} to{" "}
                {confirmedOrder.recipientName
                  ? `${confirmedOrder.recipientName} (${confirmedOrder.phoneNumber})`
                  : confirmedOrder.phoneNumber}
              </p>
              {confirmedOrder.giftNote && (
                <p className="hanging-quote mt-2.5 rounded-xl bg-[var(--surface-tint)] px-3.5 py-2 text-xs italic font-medium text-[var(--plum-text)]">
                  &ldquo;{confirmedOrder.giftNote}&rdquo;
                </p>
              )}

              {/* Copyable Tracking Code */}
              <div className="mt-5 rounded-xl border border-dashed border-[var(--rose-primary)]/40 bg-[var(--bg-blush)] p-3.5">
                <p className="text-xs font-medium text-[var(--rose-muted)]">
                  Your Tracking Code
                </p>
                <div className="mt-2 flex items-center justify-center gap-3">
                  <span className="font-mono text-xl font-bold tracking-wider text-[var(--plum-text)] slashed-zero">
                    {confirmedOrder.trackingCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--rose-primary)] transition-colors hover:bg-[var(--surface-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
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
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-rose-cta-gradient px-5 py-3 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
              >
                <span>Track This Order</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] px-5 py-3 text-sm font-semibold text-[var(--plum-text)] transition-colors hover:bg-[var(--surface-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Checkout Form */
          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="ghana-phone"
                className="block text-sm font-semibold text-[var(--plum-text)]"
              >
                Recipient Ghana Phone Number
              </label>
              <div className="relative mt-1.5">
                <Smartphone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--rose-muted)]" />
                <input
                  id="ghana-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder={`${NETWORK_PREFIXES[bundle.network][0]}0000000`}
                  maxLength={10}
                  value={sanitizedPhone}
                  onChange={(e) => setPhone(e.target.value)}
                  onBlur={() => setTouched(true)}
                  aria-invalid={
                    showFormatError ||
                    showEmptyError ||
                    isNetworkMismatch ||
                    isUnknownPrefix
                  }
                  aria-describedby="phone-validation-msg"
                  className={`w-full rounded-2xl border bg-[var(--surface-card)] py-2.5 pl-10 pr-24 text-sm font-medium text-[var(--plum-text)] placeholder:text-[var(--rose-muted)]/50 slashed-zero transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] sm:text-base ${
                    showFormatError ||
                    showEmptyError ||
                    isNetworkMismatch ||
                    isUnknownPrefix
                      ? "border-[#E04875]"
                      : "border-[var(--border-soft)] focus:border-[var(--rose-primary)]"
                  }`}
                />
                {detectedNetwork && (
                  <span
                    className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      NETWORK_META[detectedNetwork].badgeBg
                    } ${NETWORK_META[detectedNetwork].badgeText} ${
                      NETWORK_META[detectedNetwork].badgeBorder
                    }`}
                  >
                    {detectedNetwork}
                  </span>
                )}
              </div>
              <div id="phone-validation-msg" className="mt-1.5 min-h-[18px]">
                {showEmptyError && (
                  <p className="text-xs font-medium text-[#E04875]">
                    Please enter a 10-digit {bundle.network} mobile number.
                  </p>
                )}
                {isNetworkMismatch && detectedNetwork && (
                  <p className="text-xs font-medium text-[#E04875] tabular-slashed">
                    This is a {detectedNetwork} number ({sanitizedPhone.slice(0, 3)}
                    ). Please enter a {bundle.network} number (
                    {NETWORK_PREFIXES[bundle.network].join(", ")}) for this
                    bundle.
                  </p>
                )}
                {!isNetworkMismatch && isUnknownPrefix && (
                  <p className="text-xs font-medium text-[#E04875] tabular-slashed">
                    Prefix {sanitizedPhone.slice(0, 3)} is not recognized for{" "}
                    {bundle.network} ({NETWORK_PREFIXES[bundle.network].join(", ")}
                    ).
                  </p>
                )}
                {showFormatError && (
                  <p className="text-xs font-medium text-[#E04875] slashed-zero">
                    Must be 10 digits (e.g.{" "}
                    {NETWORK_PREFIXES[bundle.network][0]}8192045).
                  </p>
                )}
                {!showEmptyError &&
                  !isNetworkMismatch &&
                  !isUnknownPrefix &&
                  !showFormatError &&
                  isPhoneValid && (
                    <p className="text-xs font-medium text-[var(--rose-primary)]">
                      Valid {bundle.network} number ready for delivery.
                    </p>
                  )}
              </div>
            </div>

            {/* Payment Method Selection */}
            <fieldset>
              <legend className="text-sm font-semibold text-[var(--plum-text)]">
                Payment Method
              </legend>
              <div className="mt-1.5 grid grid-cols-2 gap-2.5">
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
                      className={`flex flex-col items-start rounded-2xl border p-2.5 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] ${
                        selected
                          ? "border-[var(--rose-primary)] bg-[var(--surface-card)] shadow-rose-card"
                          : "border-[var(--border-soft)] bg-[var(--surface-card)]/70 hover:bg-[var(--surface-card)]"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <Icon
                          className={`h-4 w-4 ${
                            selected ? "text-[var(--rose-primary)]" : "text-[var(--rose-muted)]"
                          }`}
                        />
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            selected ? "bg-[var(--rose-primary)]" : "bg-[var(--border-soft)]"
                          }`}
                        />
                      </div>
                      <span className="mt-1.5 text-sm font-semibold text-[var(--plum-text)] whitespace-nowrap">
                        {method.title}
                      </span>
                      <span className="text-xs font-medium text-[var(--rose-muted)] tabular-slashed">
                        {method.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Optional Gift Toggle */}
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)]/80 p-2.5">
              <button
                type="button"
                role="switch"
                aria-checked={isGift}
                onClick={() => setIsGift((prev) => !prev)}
                className="flex w-full items-center justify-between gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-rose-soft)] text-[var(--rose-primary)]">
                    <Gift className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-[var(--plum-text)]">
                      Send as a rose gift
                    </span>
                    <span className="block text-xs font-medium text-[var(--rose-muted)]">
                      Add a recipient name &amp; short note
                    </span>
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
                    isGift
                      ? "bg-[var(--rose-primary)]"
                      : "bg-[var(--border-soft)]"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                      isGift ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </span>
              </button>

              {isGift && (
                <div className="mt-4 space-y-3 border-t border-[var(--border-soft)] pt-3.5">
                  <div>
                    <label
                      htmlFor="gift-recipient-name"
                      className="block text-xs font-semibold text-[var(--plum-text)]"
                    >
                      Recipient&apos;s Name
                    </label>
                    <input
                      id="gift-recipient-name"
                      type="text"
                      maxLength={60}
                      placeholder="e.g. Ama"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-blush)] px-3.5 py-2 text-sm font-medium text-[var(--plum-text)] placeholder:text-[var(--rose-muted)]/60 focus:border-[var(--rose-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="gift-note"
                      className="block text-xs font-semibold text-[var(--plum-text)]"
                    >
                      Short Rose Note
                    </label>
                    <input
                      id="gift-note"
                      type="text"
                      maxLength={140}
                      placeholder="Stay connected, my love"
                      value={giftNote}
                      onChange={(e) => setGiftNote(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-blush)] px-3.5 py-2 text-sm font-medium text-[var(--plum-text)] placeholder:text-[var(--rose-muted)]/60 focus:border-[var(--rose-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {ROSE_GIFT_NOTES.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setGiftNote(preset)}
                          className="rounded-full border border-[var(--border-soft)] bg-[var(--surface-tint)] px-2.5 py-1 text-xs font-medium text-[var(--rose-primary)] transition-colors hover:border-[var(--rose-primary)]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {submitError && (
              <p
                role="alert"
                className="rounded-2xl border border-[#E04875]/40 bg-[#E04875]/10 px-4 py-2.5 text-xs font-medium text-[#E04875]"
              >
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-rose-cta-gradient px-6 py-3 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap slashed-zero"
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