"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Webhook } from "lucide-react";
import type { WebhookLogEntry } from "@/lib/admin-types";

export default function AdminWebhooksPage() {
  const [logs, setLogs] = useState<WebhookLogEntry[]>([]);
  const [sourceFilter, setSourceFilter] = useState<
    "all" | "paystack" | "bundle-server"
  >("all");
  const [loading, setLoading] = useState(false);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/webhooks");
      if (res.ok) {
        const json = (await res.json()) as { logs?: WebhookLogEntry[] };
        setLogs(json.logs ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/webhooks")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { logs?: WebhookLogEntry[] } | null) => {
        if (active && json?.logs) setLogs(json.logs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filtered =
    sourceFilter === "all"
      ? logs
      : logs.filter((l) => l.source === sourceFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D64572]">
            Gateway Telemetry
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-[#2E1A22] sm:text-3xl">
            Webhook Event Logs
          </h1>
          <p className="mt-1 text-xs font-medium text-[#7A5965] sm:text-sm">
            Incoming Paystack payment confirmations and Bundle Server delivery
            callbacks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-[#F3DCE3] bg-white p-1 shadow-rose-card">
            {(
              [
                { id: "all", label: "All" },
                { id: "paystack", label: "Paystack" },
                { id: "bundle-server", label: "Bundle Server" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSourceFilter(opt.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${
                  sourceFilter === opt.id
                    ? "bg-rose-cta-gradient text-white shadow-rose-button"
                    : "text-[#7A5965] hover:text-[#2E1A22]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadLogs()}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-cta-gradient px-4 py-2 text-xs font-semibold text-white shadow-rose-button whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-[#F3DCE3] bg-white p-8 text-center text-xs font-medium text-[#7A5965] shadow-rose-card">
            No webhook events recorded yet.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-2 rounded-2xl border border-[#F3DCE3] bg-white p-4 shadow-rose-card sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#D64572]">
                    <Webhook className="h-3 w-3" />
                    {item.source}
                  </span>
                  <span className="text-xs font-bold text-[#2E1A22]">
                    {item.event}
                  </span>
                  {item.trackingCode && (
                    <span className="rounded-full bg-[#FFF0F4] px-2 py-0.5 text-[11px] font-bold text-[#2E1A22] tabular-slashed">
                      {item.trackingCode}
                    </span>
                  )}
                </div>
                <p className="text-xs font-medium text-[#2E1A22]">
                  {item.outcome}
                </p>
                <p className="truncate text-[11px] font-medium text-[#7A5965] tabular-slashed">
                  Ref: {item.reference}
                  {item.payloadSummary ? ` • ${item.payloadSummary}` : ""}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                    item.status === "failed"
                      ? "border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]"
                      : "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                  }`}
                >
                  {item.status}
                </span>
                <span className="text-[11px] font-medium text-[#7A5965] tabular-slashed">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
