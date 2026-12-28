"use client";

import { useEffect, useState } from "react";
import { Lock, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import type { AdminSessionRecord } from "@/lib/admin-types";

const LOCK_PRESETS = [
  "Fulfillment temporarily paused for Bundle Server maintenance.",
  "High carrier congestion on MTN/Telecel — resuming shortly.",
  "Scheduled midnight reconciliation in progress.",
];

export default function AdminSecurityPage() {
  const [dispatchLocked, setDispatchLocked] = useState(false);
  const [dispatchLockReason, setDispatchLockReason] = useState("");
  const [alertSecurity, setAlertSecurity] = useState(true);
  const [sessions, setSessions] = useState<AdminSessionRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadSecurity = async () => {
    const res = await fetch("/api/admin/security");
    if (res.ok) {
      const json = (await res.json()) as {
        dispatchLocked: boolean;
        dispatchLockReason: string;
        alertSecurity: boolean;
        sessions: AdminSessionRecord[];
      };
      setDispatchLocked(json.dispatchLocked);
      setDispatchLockReason(json.dispatchLockReason);
      setAlertSecurity(json.alertSecurity);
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
            sessions: AdminSessionRecord[];
          } | null
        ) => {
          if (!active || !json) return;
          setDispatchLocked(json.dispatchLocked);
          setDispatchLockReason(json.dispatchLockReason);
          setAlertSecurity(json.alertSecurity);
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
          Access &amp; Killswitches
        </p>
        <h1 className="mt-1 font-serif text-2xl font-semibold text-[#2E1A22] sm:text-3xl">
          Security Center
        </h1>
        <p className="mt-1 text-xs font-medium text-[#7A5965] sm:text-sm">
          Manage emergency dispatch killswitches, active admin sessions, and
          security alerts.
        </p>
      </div>

      {feedback && (
        <p className="rounded-2xl border border-[#F3DCE3] bg-white px-4 py-2.5 text-xs font-semibold text-[#D64572] shadow-rose-card">
          {feedback}
        </p>
      )}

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
            {dispatchLocked ? "Killswitch ACTIVE (Click to Resume)" : "Enable Killswitch"}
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

          <div className="flex items-center justify-between pt-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#2E1A22]">
              <input
                type="checkbox"
                checked={alertSecurity}
                onChange={(e) => setAlertSecurity(e.target.checked)}
                className="h-4 w-4 accent-[#D64572]"
              />
              Send Telegram alerts on admin sign-in &amp; 429 lockouts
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

        <div className="mt-4 flex items-center gap-2 border-t border-[#F3DCE3] pt-4 text-xs font-medium text-[#7A5965]">
          <ShieldCheck className="h-4 w-4 text-[#10B981]" />
          <span>
            Public `/admin` and `/admin.html` return 404. Access is served only
            via `ADMIN_SECRET_PATH`.
          </span>
        </div>
      </section>
    </div>
  );
}
