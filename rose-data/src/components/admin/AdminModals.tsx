"use client";

import { useEffect, useState } from "react";
import {
  CreditCard,
  Megaphone,
  Send,
  User,
  X,
} from "lucide-react";
import type { AdminBundle, AdminOrder } from "@/lib/admin-types";

export interface AdminProfileState {
  displayName: string;
  avatarColor: string;
}

export function AdminProfileModal({
  open,
  actorEmail,
  profile,
  onSave,
  onClose,
}: {
  open: boolean;
  actorEmail: string;
  profile: AdminProfileState;
  onSave: (next: AdminProfileState) => void;
  onClose: () => void;
}) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [avatarColor, setAvatarColor] = useState(profile.avatarColor);

  if (!open) return null;

  const initials = (displayName.trim() || actorEmail || "R")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      id="adminProfileModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-profile-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#2E1A22]/40 backdrop-blur-xs transition-opacity duration-200"
      />
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#F3DCE3] bg-white p-6 shadow-rose-sheet">
        <div className="flex items-center justify-between border-b border-[#F3DCE3] pb-4">
          <div className="flex items-center gap-2.5">
            <User className="h-4 w-4 text-[#D64572]" />
            <h2
              id="admin-profile-title"
              className="font-sans text-base font-bold text-[#2E1A22]"
            >
              Admin Profile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile modal"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965] focus-visible:outline-2 focus-visible:outline-[#D64572]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex items-center gap-4">
          <span
            style={{ backgroundColor: avatarColor }}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full font-sans text-lg font-bold text-white shadow-rose-button"
          >
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#2E1A22]">
              {displayName || "Rose Admin"}
            </p>
            <p className="truncate text-xs font-medium text-[#7A5965]">
              {actorEmail}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#2E1A22]">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Rose Operations"
              className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 text-sm font-medium text-[#2E1A22] focus:border-[#D64572] focus-visible:outline-2 focus-visible:outline-[#D64572]"
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-[#2E1A22]">
              Avatar Accent
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              {[
                "#D64572",
                "#9E2A52",
                "#2E1A22",
                "#DC2626",
                "#B45309",
                "#047857",
                "#0F766E",
                "#1D4ED8",
                "#4338CA",
                "#7C3AED",
              ].map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAvatarColor(color)}
                    style={{ backgroundColor: color }}
                    aria-label={`Select color ${color}`}
                    className={`h-8 w-8 rounded-full transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] ${
                      avatarColor === color ? "scale-110 ring-2 ring-[#2E1A22] ring-offset-2" : ""
                    }`}
                  />
                )
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#F3DCE3] bg-white px-4 py-2 text-xs font-semibold text-[#7A5965] whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave({
                displayName: displayName.trim() || "Rose Admin",
                avatarColor,
              });
              onClose();
            }}
            className="rounded-full bg-rose-cta-gradient px-5 py-2 text-xs font-semibold text-white shadow-rose-button whitespace-nowrap"
          >
            Save Profile
          </button>
        </div>
      </div>
    </div>
  );
}

export function PaystackPaymentsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch("/api/admin/orders?pageSize=50")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { allFiltered?: AdminOrder[] } | null) => {
        if (active && json?.allFiltered) setOrders(json.allFiltered);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;
  const loading = !loaded;

  return (
    <div
      id="paystackPaymentsModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paystack-history-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#2E1A22]/40 backdrop-blur-xs"
      />
      <div className="relative z-10 flex max-h-[85svh] w-full max-w-2xl flex-col rounded-3xl border border-[#F3DCE3] bg-white p-6 shadow-rose-sheet">
        <div className="flex items-center justify-between border-b border-[#F3DCE3] pb-4">
          <div className="flex items-center gap-2.5">
            <CreditCard className="h-4 w-4 text-[#D64572]" />
            <h2
              id="paystack-history-title"
              className="font-sans text-base font-bold text-[#2E1A22]"
            >
              Paystack Payments History
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payments history"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto pr-1">
          {loading ? (
            <p className="py-8 text-center text-xs font-medium text-[#7A5965]">
              Loading Paystack transactions...
            </p>
          ) : orders.length === 0 ? (
            <p className="py-8 text-center text-xs font-medium text-[#7A5965]">
              No payment records found.
            </p>
          ) : (
            <div className="space-y-2.5">
              {orders.map((o) => (
                <div
                  key={o.trackingCode}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] p-3.5"
                >
                  <div className="min-w-0">
                    <p className="font-sans text-xs font-bold text-[#2E1A22] tabular-slashed">
                      {o.trackingCode} • {o.network} {o.bundleVolume}
                    </p>
                    <p className="truncate text-xs font-medium text-[#7A5965] tabular-slashed">
                      Ref: {o.paystackReference} • {o.phoneNumber}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-sans text-xs font-bold text-[#2E1A22] tabular-slashed">
                      GHS {o.priceGhs.toFixed(2)}
                    </p>
                    <span className="text-xs font-semibold capitalize text-[#D64572]">
                      {o.status} via {o.paymentMethod}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ManualDispatchModal({
  open,
  onClose,
  onDispatched,
}: {
  open: boolean;
  onClose: () => void;
  onDispatched?: () => void;
}) {
  const [bundles, setBundles] = useState<AdminBundle[]>([]);
  const [bundleId, setBundleId] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    fetch("/api/admin/bundles")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { bundles?: AdminBundle[] } | null) => {
        if (json?.bundles && json.bundles.length > 0) {
          setBundles(json.bundles);
          setBundleId((prev) => prev || json.bundles![0].id);
        }
      })
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bundleId,
          phoneNumber,
          recipientName,
          adminNote,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        order?: AdminOrder;
      };
      if (!res.ok || !json.ok) {
        setFeedback(json.error ?? "Dispatch failed.");
        return;
      }
      setFeedback(
        `Dispatched ${json.order?.trackingCode} (${json.order?.status}).`
      );
      setPhoneNumber("");
      setRecipientName("");
      setAdminNote("");
      onDispatched?.();
    } catch {
      setFeedback("Network error while dispatching.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="manualDispatchModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-dispatch-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#2E1A22]/40 backdrop-blur-xs"
      />
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#F3DCE3] bg-white p-6 shadow-rose-sheet">
        <div className="flex items-center justify-between border-b border-[#F3DCE3] pb-4">
          <div className="flex items-center gap-2.5">
            <Send className="h-4 w-4 text-[#D64572]" />
            <h2
              id="manual-dispatch-title"
              className="font-sans text-base font-bold text-[#2E1A22]"
            >
              Manual Bundle Dispatch
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close manual dispatch"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#2E1A22]">
              Select Bundle
            </label>
            <select
              value={bundleId}
              onChange={(e) => setBundleId(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 text-sm font-medium text-[#2E1A22] focus:border-[#D64572]"
            >
              {bundles.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.network} — {b.volume} (GHS {b.priceGhs.toFixed(2)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2E1A22]">
              Recipient Phone (10 digits)
            </label>
            <input
              type="tel"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="0240000000"
              className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 text-sm font-medium text-[#2E1A22] tabular-slashed focus:border-[#D64572]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2E1A22]">
              Recipient Name (optional)
            </label>
            <input
              type="text"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Ama Serwaa"
              className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 text-sm font-medium text-[#2E1A22] focus:border-[#D64572]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2E1A22]">
              Admin Note (optional)
            </label>
            <input
              type="text"
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Complimentary / WhatsApp order"
              className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 text-sm font-medium text-[#2E1A22] focus:border-[#D64572]"
            />
          </div>

          {feedback && (
            <p className="rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-semibold text-[#2E1A22]">
              {feedback}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#F3DCE3] bg-white px-4 py-2 text-xs font-semibold text-[#7A5965] whitespace-nowrap"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-rose-cta-gradient px-5 py-2 text-xs font-semibold text-white shadow-rose-button disabled:opacity-60 whitespace-nowrap"
            >
              {submitting ? "Dispatching..." : "Dispatch Now"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AdminAnnouncementModal({
  open,
  onClose,
  onPublished,
}: {
  open: boolean;
  onClose: () => void;
  onPublished?: () => void;
}) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState<"info" | "important">("info");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!open) return null;

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, message, priority }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFeedback(json.error || "Failed to publish announcement.");
        return;
      }
      setTitle("");
      setMessage("");
      setFeedback("Storefront announcement published!");
      onPublished?.();
    } catch {
      setFeedback("Network error publishing announcement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      id="adminAnnouncementModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-announcement-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#2E1A22]/40 backdrop-blur-xs"
      />
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#F3DCE3] bg-white p-6 shadow-rose-sheet">
        <div className="flex items-center justify-between border-b border-[#F3DCE3] pb-4">
          <div className="flex items-center gap-2.5">
            <Megaphone className="h-4 w-4 text-[#D64572]" />
            <h2
              id="admin-announcement-title"
              className="font-sans text-base font-bold text-[#2E1A22]"
            >
              Broadcast Storefront Notice
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close announcement modal"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handlePublish} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#2E1A22]">
              Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="MTN Instant Delivery Active"
              className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 text-sm font-medium text-[#2E1A22]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2E1A22]">
              Message
            </label>
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="All MTN & Telecel orders are delivering in under 60 seconds."
              className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 text-sm font-medium text-[#2E1A22]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2E1A22]">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) =>
                setPriority(e.target.value === "important" ? "important" : "info")
              }
              className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 text-sm font-medium text-[#2E1A22]"
            >
              <option value="info">Standard Notice</option>
              <option value="important">Important Alert</option>
            </select>
          </div>

          {feedback && (
            <p className="rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-semibold text-[#2E1A22]">
              {feedback}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#F3DCE3] bg-white px-4 py-2 text-xs font-semibold text-[#7A5965] whitespace-nowrap"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-rose-cta-gradient px-5 py-2 text-xs font-semibold text-white shadow-rose-button disabled:opacity-60 whitespace-nowrap"
            >
              {saving ? "Publishing..." : "Publish Notice"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
