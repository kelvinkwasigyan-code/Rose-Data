"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCircle2, CreditCard, History, Save, Send } from "lucide-react";
import {
  DEFAULT_STORE_SETTINGS,
  type AuditLogEntry,
  type StorefrontSettings,
} from "@/lib/admin-types";
import { PushSubscribeButton } from "@/components/PushSubscribeButton";
import AdminAuditPage from "../audit/page";
import AdminSecurityPage from "../security/page";
import AdminWebhooksPage from "../webhooks/page";

type SettingsSectionTab = "general" | "webhooks" | "audit" | "security";

export default function AdminSettingsPage() {
  const [sectionTab, setSectionTab] = useState<SettingsSectionTab>("general");
  const [settings, setSettings] = useState<StorefrontSettings>(
    DEFAULT_STORE_SETTINGS
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [saved, setSaved] = useState(false);
  const [testingAlert, setTestingAlert] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          json: {
            settings?: StorefrontSettings;
            auditLogs?: AuditLogEntry[];
          } | null
        ) => {
          if (!active || !json) return;
          if (json.settings) setSettings(json.settings);
          if (json.auditLogs) setAuditLogs(json.auditLogs);
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2400);
      const refreshed = await fetch("/api/admin/settings").then((r) =>
        r.ok ? r.json() : null
      );
      if (refreshed?.auditLogs) setAuditLogs(refreshed.auditLogs);
    }
  };

  const handleSendTestAlert = async () => {
    if (testingAlert) return;
    setTestingAlert(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/alerts/test", { method: "POST" });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setTestResult({
          ok: false,
          message: json.error ?? "Unable to send test Telegram alert.",
        });
        return;
      }
      setTestResult({
        ok: true,
        message: "Test Telegram alert sent!",
      });
    } finally {
      setTestingAlert(false);
    }
  };

  const handleSendTestEmail = async () => {
    setTestingAlert(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/email/test", { method: "POST" });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      setTestResult({
        ok: Boolean(res.ok && json.ok),
        message: json.message ?? json.error ?? "Email test completed.",
      });
    } finally {
      setTestingAlert(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#2E1A22] sm:text-3xl">
            Settings &amp; Alerts
          </h1>
          <p className="mt-1 text-xs font-medium text-[#7A5965] sm:text-sm">
            Configure Paystack fee handling, Telegram/Email notifications, and
            review admin audit logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PushSubscribeButton role="admin" label="Admin Push" />
          {saved && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-semibold text-[#065F46]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Settings saved
            </span>
          )}
        </div>
      </div>

      {/* Settings Sub-Navigation (General, Webhooks, Audit, Security) */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#F3DCE3] bg-white p-1.5 shadow-rose-card sm:inline-flex sm:flex-wrap"
      >
        {(
          [
            { id: "general", label: "General & Alerts" },
            { id: "webhooks", label: "Webhooks" },
            { id: "audit", label: "Audit Logs" },
            { id: "security", label: "Security" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={sectionTab === tab.id}
            onClick={() => setSectionTab(tab.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              sectionTab === tab.id
                ? "bg-rose-cta-gradient text-white shadow-rose-button"
                : "text-[#7A5965] hover:text-[#2E1A22]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {sectionTab === "webhooks" ? (
        <AdminWebhooksPage />
      ) : sectionTab === "audit" ? (
        <AdminAuditPage />
      ) : sectionTab === "security" ? (
        <AdminSecurityPage />
      ) : (
        <>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Paystack Fee Handling */}
        <section className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6">
          <div className="flex items-center gap-2 border-b border-[#F3DCE3] pb-3">
            <CreditCard className="h-4 w-4 text-[#D64572]" />
            <h2 className="font-sans text-base font-bold text-[#2E1A22]">
              Paystack Fee Handling
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                {
                  id: "absorb" as const,
                  title: "Absorb Paystack Fee",
                  desc: "Customer pays exact bundle price; fee is deducted from profit.",
                },
                {
                  id: "pass_to_customer" as const,
                  title: "Pass Fee to Customer",
                  desc: "Adds Paystack processing fee at checkout so margin stays fixed.",
                },
              ] as const
            ).map((opt) => {
              const selected = settings.paystackFeeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setSettings((s) => ({ ...s, paystackFeeMode: opt.id }))
                  }
                  className={`rounded-2xl border p-4 text-left transition-colors ${
                    selected
                      ? "border-[#D64572] bg-[#FFF7F9] shadow-rose-card"
                      : "border-[#F3DCE3] bg-white hover:bg-[#FFF7F9]"
                  }`}
                >
                  <p className="text-sm font-bold text-[#2E1A22]">{opt.title}</p>
                  <p className="mt-1 text-xs font-medium text-[#7A5965]">
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Notification Alerts */}
        <section className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6">
          <div className="flex items-center gap-2 border-b border-[#F3DCE3] pb-3">
            <Bell className="h-4 w-4 text-[#D64572]" />
            <h2 className="font-sans text-base font-bold text-[#2E1A22]">
              Telegram &amp; Email Alerts
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tg-chat-id"
                className="block text-xs font-semibold text-[#2E1A22]"
              >
                Telegram Chat ID
              </label>
              <input
                id="tg-chat-id"
                type="text"
                placeholder="e.g. -100192837465"
                value={settings.telegramChatId}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, telegramChatId: e.target.value }))
                }
                className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-4 py-2.5 text-sm font-medium text-[#2E1A22] tabular-slashed"
              />
            </div>

            <div>
              <label
                htmlFor="alert-email"
                className="block text-xs font-semibold text-[#2E1A22]"
              >
                Alert Email Address
              </label>
              <input
                id="alert-email"
                type="email"
                placeholder="roseakyaao@gmail.com"
                value={settings.alertEmail}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, alertEmail: e.target.value }))
                }
                className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-4 py-2.5 text-sm font-medium text-[#2E1A22]"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {(
              [
                { key: "alertNewPaid", label: "New paid orders" },
                { key: "alertFailed", label: "Failed fulfillments" },
                { key: "alertSecurity", label: "Security & login events" },
                {
                  key: "alertLowStock",
                  label:
                    "Low supplier stock (Warning ≤ GHS 150 / Critical ≤ GHS 50)",
                },
              ] as const
            ).map((toggle) => {
              const enabled = settings[toggle.key];
              return (
                <button
                  key={toggle.key}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() =>
                    setSettings((s) => ({
                      ...s,
                      [toggle.key]: !s[toggle.key],
                    }))
                  }
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-4 py-3 text-left"
                >
                  <span className="text-xs font-semibold text-[#2E1A22] tabular-slashed">
                    {toggle.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      enabled ? "bg-[#D64572]" : "bg-[#F3DCE3]"
                    }`}
                  >
                    <span
                      className={`h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                        enabled ? "translate-x-4.5" : "translate-x-1"
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-cta-gradient px-5 py-2.5 text-xs font-semibold text-white shadow-rose-button whitespace-nowrap sm:text-sm"
            >
              <Save className="h-4 w-4" />
              <span>Save Settings &amp; Alerts</span>
            </button>

            <button
              type="button"
              disabled={testingAlert}
              onClick={() => void handleSendTestAlert()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-4 py-2.5 text-xs font-semibold text-[#2E1A22] hover:bg-[#FFF0F4] disabled:opacity-60 whitespace-nowrap sm:text-sm"
            >
              <Send className="h-3.5 w-3.5 text-[#D64572]" />
              <span>
                {testingAlert ? "Sending..." : "Send Test Telegram Alert"}
              </span>
            </button>

            <button
              type="button"
              disabled={testingAlert}
              onClick={() => void handleSendTestEmail()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-white px-4 py-2.5 text-xs font-semibold text-[#2E1A22] hover:bg-[#FFF7F9] disabled:opacity-60 whitespace-nowrap sm:text-sm"
            >
              <span>Test Email Alert</span>
            </button>
          </div>

          {testResult && (
            <p
              className={`mt-3 text-xs font-semibold ${
                testResult.ok ? "text-[#065F46]" : "text-[#B91C1C]"
              }`}
            >
              {testResult.message}
            </p>
          )}
        </section>
      </form>

      {/* Full Audit Log */}
      <section className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6">
        <div className="flex items-center gap-2 border-b border-[#F3DCE3] pb-3">
          <History className="h-4 w-4 text-[#D64572]" />
          <h2 className="font-sans text-base font-bold text-[#2E1A22]">
            Admin Audit Log
          </h2>
        </div>

        <div className="mt-3 divide-y divide-[#F3DCE3]">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:items-center"
            >
              <p className="text-xs font-semibold text-[#2E1A22] tabular-slashed">
                <span className="rounded-full bg-[#FCE7EE] px-2 py-0.5 text-[11px] font-semibold text-[#D64572]">
                  {log.action}
                </span>{" "}
                <span className="ml-1 font-bold">{log.target}</span> —{" "}
                <span className="font-medium text-[#7A5965]">
                  {log.details}
                </span>
              </p>
              <span className="shrink-0 text-xs font-medium text-[#7A5965] tabular-slashed">
                {log.actorEmail}
              </span>
            </div>
          ))}
        </div>
      </section>
        </>
      )}
    </div>
  );
}