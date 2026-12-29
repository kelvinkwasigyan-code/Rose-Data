"use client";

import Image from "next/image";
import { useState } from "react";
import { KeyRound, LogOut, ShieldCheck } from "lucide-react";

export function AdminPinLockScreen({
  actorEmail,
  basePath,
  onUnlocked,
}: {
  actorEmail: string;
  basePath: string;
  onUnlocked?: () => void;
}) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      setError("Enter your 6-digit unlock code.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/security/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const json = (await res.json()) as { unlocked?: boolean; error?: string };

      if (!res.ok || !json.unlocked) {
        setError(json.error || "Incorrect 6-digit code.");
        if (res.status === 401 && json.error?.includes("Session expired")) {
          window.location.replace(`${basePath}/login`);
        }
        return;
      }

      try {
        localStorage.setItem("rose_admin_last_active", String(Date.now()));
        sessionStorage.setItem("rose_admin_verified", "1");
      } catch {
        // Ignore storage errors
      }

      if (onUnlocked) {
        onUnlocked();
      } else {
        window.location.reload();
      }
    } catch {
      setError("Unable to verify code right now.");
    } finally {
      setLoading(false);
    }
  };

  const handleFullSignOut = async () => {
    try {
      localStorage.removeItem("rose_admin_last_active");
      sessionStorage.removeItem("rose_admin_verified");
    } catch {
      // Ignore storage errors
    }
    await fetch("/api/admin/auth", { method: "DELETE" });
    window.location.replace(`${basePath}/login`);
  };

  return (
    <div className="fixed inset-0 z-[95] flex min-h-svh items-center justify-center bg-[#FFF7F9]/95 px-4 backdrop-blur-md">
      <div className="w-full max-w-sm rounded-3xl border border-[#F3DCE3] bg-white p-6 shadow-rose-sheet sm:p-7">
        <div className="flex flex-col items-center text-center">
          <Image
            src="/rose-admin-logo.jpg"
            alt="Rose Ops"
            width={56}
            height={56}
            className="h-14 w-14 rounded-2xl object-contain"
          />
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-1 text-[11px] font-semibold text-[#D64572]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Portal Locked (Idle 1h)
          </span>
          <h1 className="mt-3 font-serif text-2xl font-semibold text-[#2E1A22]">
            Enter 6-Digit Code
          </h1>
          <p className="mt-1 text-xs font-medium text-[#7A5965]">
            Signed in as {actorEmail || "admin"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="idle-pin-input" className="sr-only">
              6-digit unlock code
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5965]" />
              <input
                id="idle-pin-input"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                autoFocus
                autoComplete="one-time-code"
                value={pin}
                onChange={(e) =>
                  setPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="••••••"
                className="w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] py-3 pl-10 pr-4 text-center font-mono text-xl font-bold tracking-[0.45em] text-[#2E1A22] placeholder:tracking-[0.35em] placeholder:text-[#7A5965]/40 tabular-slashed focus:border-[#D64572] focus:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2 text-center text-xs font-semibold text-[#9F1239]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || pin.length !== 6}
            className="w-full rounded-full bg-rose-cta-gradient py-3 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-60 whitespace-nowrap"
          >
            {loading ? "Unlocking..." : "Unlock Portal"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => void handleFullSignOut()}
          className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full border border-[#F3DCE3] bg-[#FFF7F9] py-2 text-xs font-semibold text-[#7A5965] hover:text-[#2E1A22] whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5 text-[#D64572]" />
          <span>Sign out &amp; use password</span>
        </button>
      </div>
    </div>
  );
}
