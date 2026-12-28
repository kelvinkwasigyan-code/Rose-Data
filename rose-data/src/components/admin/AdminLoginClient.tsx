"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";

export function AdminLoginClient({ adminBasePath }: { adminBasePath: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() || undefined, password }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setError(data.error ?? "Invalid credentials.");
        return;
      }
      router.replace(adminBasePath);
      router.refresh();
    } catch {
      setError("Unable to reach authentication server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-svh w-full flex-col overflow-x-clip bg-[#FFF7F9] text-[#2E1A22]">
      <header className="border-b border-[#F3DCE3] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[#F3DCE3] bg-white p-0.5 shadow-rose-card"
            >
              <Image
                src="/rose-logo.png"
                alt=""
                width={32}
                height={32}
                className="h-full w-full object-contain"
              />
            </span>
            <span className="font-serif text-xl font-semibold text-[#2E1A22]">
              Rose Data
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-white px-4 py-2 text-xs font-semibold text-[#2E1A22] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#D64572]" />
            <span>Storefront</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center bg-rose-hero-mesh px-4 py-10">
        <section
          aria-labelledby="admin-login-heading"
          className="w-full max-w-md rounded-3xl border border-[#F3DCE3] bg-white p-6 shadow-rose-card sm:p-8"
        >
          <div className="flex flex-col items-center text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-cta-gradient text-white shadow-rose-button">
              <Lock className="h-5 w-5" />
            </span>
            <h1
              id="admin-login-heading"
              className="mt-4 font-serif text-2xl font-semibold text-[#2E1A22] sm:text-3xl"
            >
              Rose Data Admin
            </h1>
            <p className="mt-1.5 max-w-xs text-xs font-medium leading-relaxed text-[#7A5965] sm:text-sm">
              Sign in with your Supabase admin account or admin password to
              manage operations.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-[#2E1A22]"
              >
                Admin Email (optional for password-only)
              </label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rosedata.gh"
                className="mt-1.5 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-4 py-2.5 text-sm font-medium text-[#2E1A22] placeholder:text-[#7A5965]/60 focus:border-[#D64572] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-[#2E1A22]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] py-2.5 pl-4 pr-11 text-sm font-medium text-[#2E1A22] placeholder:text-[#7A5965]/60 focus:border-[#D64572] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7A5965] hover:text-[#2E1A22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-[#DC2626]/30 bg-[#FEE2E2]/60 px-3 py-2 text-xs font-semibold text-[#B91C1C]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-rose-cta-gradient px-5 py-3 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
            >
              {loading ? "Signing in..." : "Unlock Admin Console"}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-center gap-1.5 border-t border-[#F3DCE3] pt-4 text-xs font-medium text-[#7A5965]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#D64572]" />
            <span>Protected by Supabase Auth &amp; Rate Limiting</span>
          </div>
        </section>
      </main>
    </div>
  );
}
