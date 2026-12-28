"use client";

import { useEffect, useState } from "react";
import { History, Search, Trash2 } from "lucide-react";
import type { AuditLogEntry } from "@/lib/admin-types";

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [search, setSearch] = useState("");
  const [clearing, setClearing] = useState(false);

  const loadLogs = async () => {
    const res = await fetch("/api/admin/overview");
    if (res.ok) {
      const json = (await res.json()) as { auditLogs?: AuditLogEntry[] };
      setLogs(json.auditLogs ?? []);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { auditLogs?: AuditLogEntry[] } | null) => {
        if (active && json?.auditLogs) setLogs(json.auditLogs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleClear = async () => {
    setClearing(true);
    try {
      const res = await fetch("/api/admin/clear-audit-logs", {
        method: "DELETE",
      });
      if (res.ok) {
        await loadLogs();
      }
    } finally {
      setClearing(false);
    }
  };

  const q = search.trim().toLowerCase();
  const filtered = q
    ? logs.filter(
        (l) =>
          l.action.toLowerCase().includes(q) ||
          l.target.toLowerCase().includes(q) ||
          l.details.toLowerCase().includes(q) ||
          l.actorEmail.toLowerCase().includes(q)
      )
    : logs;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D64572]">
            Compliance &amp; Accountability
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-[#2E1A22] sm:text-3xl">
            Audit Logs
          </h1>
          <p className="mt-1 text-xs font-medium text-[#7A5965] sm:text-sm">
            Chronological trail of order retries, refunds, pricing unlocks, and
            security actions.
          </p>
        </div>

        <button
          type="button"
          disabled={clearing}
          onClick={() => void handleClear()}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#FCA5A5] bg-[#FEE2E2]/60 px-4 py-2 text-xs font-semibold text-[#B91C1C] whitespace-nowrap"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>{clearing ? "Clearing..." : "Clear Audit Logs"}</span>
        </button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5965]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter audit trail by action, RD-XXXX, or actor"
          className="w-full rounded-2xl border border-[#F3DCE3] bg-white py-2.5 pl-10 pr-4 text-xs font-medium text-[#2E1A22] shadow-rose-card"
        />
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-[#F3DCE3] bg-white p-8 text-center text-xs font-medium text-[#7A5965] shadow-rose-card">
            No matching audit entries.
          </div>
        ) : (
          filtered.map((log) => (
            <div
              key={log.id}
              className="flex flex-col justify-between gap-2 rounded-2xl border border-[#F3DCE3] bg-white p-4 shadow-rose-card sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <History className="h-3.5 w-3.5 shrink-0 text-[#D64572]" />
                  <span className="text-xs font-bold text-[#D64572]">
                    {log.action}
                  </span>
                  <span className="text-xs font-bold text-[#2E1A22] tabular-slashed">
                    • {log.target}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#2E1A22]">
                  {log.details}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-[#7A5965]">
                  Actor: {log.actorEmail}
                </p>
              </div>
              <span className="shrink-0 text-[11px] font-medium text-[#7A5965] tabular-slashed">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
