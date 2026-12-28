"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { AdminSessionRecord } from "@/lib/admin-types";

const LOCK_PRESETS = [
  "Fulfillment temporarily paused for scheduled maintenance.",
  "High carrier congestion on MTN/Telecel — resuming shortly.",
  "Scheduled midnight reconciliation in progress.",
];

const SECURITY_CONTROLS = [
  {
    title: "Hidden Admin Route",
    detail: "Public /admin and /admin.html return 404 via ADMIN_SECRET_PATH.",
  },
  {
    title: "Signed HTTP-Only Sessions",
    detail: "HMAC-SHA256 signed cookies with 12-hour TTL & revocation.",
  },
  {
    title: "Login Brute-Force Protection",
    detail: "Rate-limited to 5 failed attempts per 15 minutes with alerts.",
  },
  {
    title: "Webhook Signature Verification",
    detail: "Paystack (HMAC-SHA512) & Fulfillment (HMAC-SHA256) verified.",
  },
  {
    title: "Password-Locked Pricing",
    detail: "Wholesale & retail price edits require password confirmation.",
  },
];

export default function AdminSecurityPage() {
  const [dispatchLocked, setDispatchLocked] = useState(false);
  const [dispatchLockReason, setDispatchLockReason] = useState("");
  const [alertSecurity, setAlertSecurity] = useState(true);
  const [sessions, setSessions] = useState<AdminSessionRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [hasPinConfigured, setHasPinConfigured] = useState(false);
  const [pinCode, setPinCode] = useState("");
  const [confirmPinCode, setConfirmPinCode] = useState("");
  const [savingPin, setSavingPin] = useState(false);
  const [pinFeedback, setPinFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const loadSecurity = async () => {
    const res = await fetch("/api/admin/security");
    if (res.ok) {
      const json = (await res.json()) as {
        dispatchLocked: boolean;
        dispatchLockReason: string;
        alertSecurity: boolean;
        hasPinConfigured?: boolean;
        sessions: AdminSessionRecord[];
      };
      setDispatchLocked(json.dispatchLocked);
      setDispatchLockReason(json.dispatchLockReason);
      setAlertSecurity(json.alertSecurity);
      setHasPinConfigured(Boolean(json.hasPinConfigured));
      setSessions(json.sessions ?? []);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/security")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          json: {
            dispatchLocked: boolean;
            dispatchLockReason: string;
            alertSecurity: boolean;
            hasPinConfigured?: boolean;
            sessions: AdminSessionRecord[];
          } | null
        ) => {
          if (!active || !json) return;
          setDispatchLocked(json.dispatchLocked);
          setDispatchLockReason(json.dispatchLockReason);
          setAlertSecurity(json.alertSecurity);
          setHasPinConfigured(Boolean(json.hasPinConfigured));
          setSessions(json.sessions ?? []);
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const saveSecurity = async (patch?: {
    dispatchLocked?: boolean;
    dispatchLockReason?: string;
    alertSecurity?: boolean;
  }) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/security", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          patch ?? { dispatchLocked, dispatchLockReason, alertSecurity }
        ),
      });
      if (res.ok) {
        setFeedback("Security configuration saved.");
        await loadSecurity();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwFeedback(null);
    if (newPassword.trim().length < 8) {
      setPwFeedback({
        ok: false,
        message: "New password must be at least 8 characters.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwFeedback({
        ok: false,
        message: "New password and confirmation do not match.",
      });
      return;
    }

    setChangingPw(true);
    try {
      const res = await fetch("/api/admin/security/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setPwFeedback({
          ok: false,
          message: json.error ?? "Failed to update password.",
        });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwFeedback({
        ok: true,
        message: json.message ?? "Admin password updated successfully.",
      });
    } finally {
      setChangingPw(false);
    }
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinFeedback(null);
    if (!/^\d{6}$/.test(pinCode)) {
      setPinFeedback({
        ok: false,
        message: "Code must be exactly 6 digits.",
      });
      return;
    }
    if (pinCode !== confirmPinCode) {
      setPinFeedback({
        ok: false,
        message: "6-digit codes do not match.",
      });
      return;
    }
    setSavingPin(true);
    try {
      const res = await fetch("/api/admin/security/pin", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinCode, confirmPin: confirmPinCode }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setPinFeedback({
          ok: false,
          message: json.error ?? "Failed to save 6-digit code.",
        });
        return;
      }
      setPinCode("");
      setConfirmPinCode("");
      setHasPinConfigured(true);
      setPinFeedback({
        ok: true,
        message: "6-digit idle unlock code saved.",
      });
    } finally {
      setSavingPin(false);
    }
  };

  const handleRemovePin = async () => {
    setSavingPin(true);
    setPinFeedback(null);
    try {
      const res = await fetch("/api/admin/security/pin", { method: "DELETE" });
      if (res.ok) {
        setHasPinConfigured(false);
        setPinFeedback({
          ok: true,
          message: "6-digit idle unlock code removed.",
        });
      }
    } finally {
      setSavingPin(false);
    }
  };

  const revokeSession = async (sessionId: string) => {
    const res = await fetch("/api/admin/security/sessions/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    });
    if (res.ok) {
      setFeedback("Session revoked.");
      await loadSecurity();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#D64572]">
          Access &amp; Protection
        </p>
        <h1 className="mt-1 font-serif text-2xl font-semibold text-[#2E1A22] sm:text-3xl">
          Security Center
        </h1>
        <p className="mt-1 text-xs font-medium text-[#7A5965] sm:text-sm">
          Update your admin password, manage emergency killswitches, and monitor
          active sessions.
        </p>
      </div>

      {feedback && (
        <p className="rounded-2xl border border-[#F3DCE3] bg-white px-4 py-2.5 text-xs font-semibold text-[#D64572] shadow-rose-card">
          {feedback}
        </p>
      )}

      {/* Change Admin Password */}
      <section className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3DCE3] pb-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-[#D64572]" />
            <div>
              <h2 className="font-sans text-base font-bold text-[#2E1A22]">
                Change Admin Password
              </h2>
              <p className="text-xs font-medium text-[#7A5965]">
                Applies immediately to Admin Console sign-in and Pricing Editor
                unlocks.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-1.5 text-xs font-semibold text-[#7A5965] hover:text-[#2E1A22]"
          >
            {showPasswords ? (
              <EyeOff className="h-3.5 w-3.5" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
            <span>{showPasswords ? "Hide" : "Show"}</span>
          </button>
        </div>

        <form
          onSubmit={handleChangePassword}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <div>
            <label className="block text-xs font-semibold text-[#2E1A22]">
              Current Password
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 text-xs font-medium text-[#2E1A22]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2E1A22]">
              New Password (8+ chars)
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 text-xs font-medium text-[#2E1A22]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2E1A22]">
              Confirm New Password
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm password"
              className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 text-xs font-medium text-[#2E1A22]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 sm:col-span-3">
            {pwFeedback ? (
              <p
                className={`text-xs font-semibold ${
                  pwFeedback.ok ? "text-[#065F46]" : "text-[#B91C1C]"
                }`}
              >
                {pwFeedback.message}
              </p>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={changingPw}
              className="rounded-full bg-rose-cta-gradient px-5 py-2 text-xs font-semibold text-white shadow-rose-button disabled:opacity-60 whitespace-nowrap"
            >
              {changingPw ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </section>

      {/* 6-Digit Idle Unlock Code Card */}
      <section className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3DCE3] pb-4">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 text-[#D64572]" />
            <div>
              <h2 className="font-sans text-base font-bold text-[#2E1A22]">
                6-Digit Idle Unlock Code
              </h2>
              <p className="text-xs font-medium text-[#7A5965]">
                Quickly unlock the admin portal with a 6-digit code after 1 hour of inactivity.
              </p>
            </div>
          </div>

          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              hasPinConfigured
                ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                : "border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965]"
            }`}
          >
            {hasPinConfigured ? "Code Active" : "Not Set"}
          </span>
        </div>

        <form onSubmit={handleSavePin} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#2E1A22]">
              New 6-Digit Code
            </label>
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              required
              value={pinCode}
              onChange={(e) =>
                setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="6 digits (e.g. 123456)"
              className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 font-mono text-xs font-semibold tracking-widest text-[#2E1A22] tabular-slashed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2E1A22]">
              Confirm 6-Digit Code
            </label>
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              required
              value={confirmPinCode}
              onChange={(e) =>
                setConfirmPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="Re-enter 6 digits"
              className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 font-mono text-xs font-semibold tracking-widest text-[#2E1A22] tabular-slashed"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 sm:col-span-2">
            {pinFeedback ? (
              <p
                className={`text-xs font-semibold ${
                  pinFeedback.ok ? "text-[#065F46]" : "text-[#B91C1C]"
                }`}
              >
                {pinFeedback.message}
              </p>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              {hasPinConfigured && (
                <button
                  type="button"
                  disabled={savingPin}
                  onClick={() => void handleRemovePin()}
                  className="rounded-full border border-[#FCA5A5] bg-[#FEE2E2]/60 px-4 py-2 text-xs font-semibold text-[#B91C1C] disabled:opacity-60 whitespace-nowrap"
                >
                  Remove Code
                </button>
              )}
              <button
                type="submit"
                disabled={savingPin}
                className="rounded-full bg-rose-cta-gradient px-5 py-2 text-xs font-semibold text-white shadow-rose-button disabled:opacity-60 whitespace-nowrap"
              >
                {savingPin ? "Saving..." : hasPinConfigured ? "Update Code" : "Set 6-Digit Code"}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Dispatch Killswitch Card */}
      <section className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3DCE3] pb-4">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 text-[#D64572]" />
            <div>
              <h2 className="font-sans text-base font-bold text-[#2E1A22]">
                Checkout &amp; Dispatch Killswitch
              </h2>
              <p className="text-xs font-medium text-[#7A5965]">
                Immediately pause new customer checkouts and manual dispatches.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => {
              const next = !dispatchLocked;
              setDispatchLocked(next);
              void saveSecurity({
                dispatchLocked: next,
                dispatchLockReason,
              });
            }}
            className={`rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap ${
              dispatchLocked
                ? "bg-[#DC2626] text-white"
                : "border border-[#F3DCE3] bg-[#FFF7F9] text-[#2E1A22]"
            }`}
          >
            {dispatchLocked
              ? "Killswitch ACTIVE (Click to Resume)"
              : "Enable Killswitch"}
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <label className="block text-xs font-semibold text-[#2E1A22]">
            Customer-Facing Lock Reason
          </label>
          <input
            type="text"
            value={dispatchLockReason}
            onChange={(e) => setDispatchLockReason(e.target.value)}
            className="w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-4 py-2.5 text-xs font-medium text-[#2E1A22]"
          />

          <div className="flex flex-wrap gap-1.5">
            {LOCK_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDispatchLockReason(preset)}
                className="rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-1 text-[11px] font-semibold text-[#7A5965] hover:text-[#2E1A22]"
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#2E1A22]">
              <input
                type="checkbox"
                checked={alertSecurity}
                onChange={(e) => setAlertSecurity(e.target.checked)}
                className="h-4 w-4 accent-[#D64572]"
              />
              Send Telegram &amp; Email alerts on sign-in, password change &amp;
              lockouts
            </label>

            <button
              type="button"
              disabled={saving}
              onClick={() => void saveSecurity()}
              className="rounded-full bg-rose-cta-gradient px-5 py-2 text-xs font-semibold text-white shadow-rose-button whitespace-nowrap"
            >
              Save Security Settings
            </button>
          </div>
        </div>
      </section>

      {/* Active Sessions Manager */}
      <section className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6">
        <div className="flex items-center gap-2.5 border-b border-[#F3DCE3] pb-4">
          <Lock className="h-4 w-4 text-[#D64572]" />
          <h2 className="font-sans text-base font-bold text-[#2E1A22]">
            Active Admin Sessions
          </h2>
        </div>

        <div className="mt-4 space-y-2.5">
          {sessions.length === 0 ? (
            <p className="text-xs font-medium text-[#7A5965]">
              Current signed-in session active. New logins will appear here.
            </p>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] p-3.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2E1A22] tabular-slashed">
                    {s.actorEmail} {s.current ? "(Current)" : ""}
                  </p>
                  <p className="truncate text-[11px] font-medium text-[#7A5965] tabular-slashed">
                    IP: {s.ipAddress} • {s.userAgent}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void revokeSession(s.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#FCA5A5] bg-white px-3 py-1 text-xs font-semibold text-[#B91C1C] whitespace-nowrap"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Revoke</span>
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Active System Security Posture */}
      <section className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6">
        <div className="flex items-center gap-2.5 border-b border-[#F3DCE3] pb-4">
          <ShieldCheck className="h-4 w-4 text-[#10B981]" />
          <h2 className="font-sans text-base font-bold text-[#2E1A22]">
            Active Security Protections
          </h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SECURITY_CONTROLS.map((ctrl) => (
            <div
              key={ctrl.title}
              className="flex items-start gap-2.5 rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] p-3.5"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
              <div>
                <p className="text-xs font-bold text-[#2E1A22]">{ctrl.title}</p>
                <p className="mt-0.5 text-[11px] font-medium text-[#7A5965]">
                  {ctrl.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
