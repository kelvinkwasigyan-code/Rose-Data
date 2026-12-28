"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Megaphone,
  Moon,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  DEFAULT_NETWORK_STATUSES,
  deleteAnnouncement,
  getAnnouncementsServerSnapshot,
  getAnnouncementsSnapshot,
  getNetworkStatusesServerSnapshot,
  getNetworkStatusesSnapshot,
  getRecentOrdersServerSnapshot,
  getRecentOrdersSnapshot,
  INITIAL_ORDERS,
  NETWORK_META,
  NETWORK_STATUS_META,
  publishAnnouncement,
  saveNetworkStatuses,
  subscribeAnnouncements,
  subscribeNetworkStatuses,
  subscribeRecentOrders,
  type NetworkId,
  type NetworkSpeedStatus,
  type OrderRecord,
} from "@/data/bundles";

const NETWORKS: NetworkId[] = ["MTN", "Telecel", "AT"];
const STATUS_OPTIONS: NetworkSpeedStatus[] = ["Fast", "Normal", "Delayed"];
const ORDER_STATUS_OPTIONS = [
  "placed",
  "confirmed",
  "dispatched",
  "delivered",
  "failed",
] as const;

type AdminOrder = Omit<OrderRecord, "status"> & {
  status: (typeof ORDER_STATUS_OPTIONS)[number];
};

interface StockWalletInfo {
  business_name: string;
  stock_balance_ghs: number;
  earned_profit_ghs: number;
}

export default function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [stockWallet, setStockWallet] = useState<StockWalletInfo | null>(null);
  const [dbOrders, setDbOrders] = useState<AdminOrder[] | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [retryingCode, setRetryingCode] = useState<string | null>(null);
  const [orderSearch, setOrderSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [networkFilter, setNetworkFilter] = useState<"All" | NetworkId>("All");

  const networkStatuses = useSyncExternalStore(
    subscribeNetworkStatuses,
    getNetworkStatusesSnapshot,
    getNetworkStatusesServerSnapshot
  );

  const recentOrders = useSyncExternalStore(
    subscribeRecentOrders,
    getRecentOrdersSnapshot,
    getRecentOrdersServerSnapshot
  );

  const announcements = useSyncExternalStore(
    subscribeAnnouncements,
    getAnnouncementsSnapshot,
    getAnnouncementsServerSnapshot
  );

  const [annTitle, setAnnTitle] = useState("");
  const [annMessage, setAnnMessage] = useState("");
  const [annPriority, setAnnPriority] = useState<"info" | "important">("info");

  const handleToggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  };

  const loadAdminData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [stockRes, ordersRes] = await Promise.all([
        fetch("/api/admin/stock").catch(() => null),
        fetch("/api/admin/orders").catch(() => null),
      ]);

      if (stockRes && stockRes.ok) {
        const stockJson = (await stockRes.json()) as {
          wallet?: StockWalletInfo | null;
        };
        setStockWallet(stockJson.wallet ?? null);
      }

      if (ordersRes && ordersRes.ok) {
        const ordersJson = (await ordersRes.json()) as {
          orders?: AdminOrder[];
        };
        if (Array.isArray(ordersJson.orders)) {
          setDbOrders(ordersJson.orders);
        }
      }
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth")
      .then((res) => res.json())
      .then((data: { authenticated?: boolean }) => {
        setIsAuthenticated(Boolean(data.authenticated));
      })
      .catch(() => {})
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    Promise.all([
      fetch("/api/admin/stock")
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch("/api/admin/orders")
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ]).then(([stockJson, ordersJson]) => {
      if (!active) return;
      const typedStock = stockJson as { wallet?: StockWalletInfo | null } | null;
      const typedOrders = ordersJson as { orders?: AdminOrder[] } | null;
      if (typedStock?.wallet !== undefined) {
        setStockWallet(typedStock.wallet ?? null);
      }
      if (Array.isArray(typedOrders?.orders)) {
        setDbOrders(typedOrders.orders);
      }
    });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const allOrders: AdminOrder[] = useMemo(() => {
    const baseList: AdminOrder[] = dbOrders ?? Object.values(INITIAL_ORDERS);
    const seen = new Set(baseList.map((o) => o.trackingCode));
    const localExtras = recentOrders.filter((o) => !seen.has(o.trackingCode));
    return [...localExtras, ...baseList];
  }, [dbOrders, recentOrders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return allOrders.filter((order) => {
      if (statusFilter !== "All" && order.status !== statusFilter) return false;
      if (networkFilter !== "All" && order.network !== networkFilter) {
        return false;
      }
      if (!q) return true;
      return (
        order.trackingCode.toLowerCase().includes(q) ||
        order.phoneNumber.includes(q) ||
        (order.recipientName?.toLowerCase().includes(q) ?? false) ||
        order.bundleVolume.toLowerCase().includes(q)
      );
    });
  }, [allOrders, orderSearch, statusFilter, networkFilter]);

  const kpiStats = useMemo(() => {
    const total = allOrders.length;
    const delivered = allOrders.filter((o) => o.status === "delivered").length;
    const revenue = allOrders
      .filter((o) => o.status !== "failed")
      .reduce((sum, o) => sum + o.priceGhs, 0);
    return { total, delivered, revenue };
  }, [allOrders]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setAuthError(data.error ?? "Invalid password.");
        return;
      }
      setIsAuthenticated(true);
      setPassword("");
    } catch {
      setAuthError("Unable to reach authentication server.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" }).catch(() => {});
    setIsAuthenticated(false);
    setStockWallet(null);
  };

  const handleStatusChange = async (
    network: NetworkId,
    status: NetworkSpeedStatus
  ) => {
    saveNetworkStatuses({
      ...networkStatuses,
      [network]: status,
    });
    await fetch("/api/admin/status", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ network, status }),
    }).catch(() => {});
  };

  const handleResetStatuses = async () => {
    saveNetworkStatuses(DEFAULT_NETWORK_STATUSES);
    for (const net of NETWORKS) {
      await fetch("/api/admin/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          network: net,
          status: DEFAULT_NETWORK_STATUSES[net],
        }),
      }).catch(() => {});
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    publishAnnouncement(annTitle, annMessage, annPriority);
    await fetch("/api/admin/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: annTitle,
        message: annMessage,
        priority: annPriority,
      }),
    }).catch(() => {});
    setAnnTitle("");
    setAnnMessage("");
    setAnnPriority("info");
  };

  const handleOrderStatusUpdate = async (
    trackingCode: string,
    nextStatus: AdminOrder["status"]
  ) => {
    setDbOrders((prev) =>
      prev
        ? prev.map((o) =>
            o.trackingCode === trackingCode ? { ...o, status: nextStatus } : o
          )
        : prev
    );
    await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackingCode, status: nextStatus }),
    }).catch(() => {});
  };

  const handleRetryDispatch = async (trackingCode: string) => {
    setRetryingCode(trackingCode);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackingCode }),
      });
      if (res.ok) {
        await loadAdminData();
      }
    } finally {
      setRetryingCode(null);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    deleteAnnouncement(id);
    await fetch(`/api/admin/announcements?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => {});
  };

  return (
    <div className="min-h-svh w-full overflow-x-clip bg-rose-hero-mesh text-[var(--plum-text)] transition-colors duration-200">
      <header className="sticky top-0 z-30 border-b border-[var(--border-soft)]/80 bg-white/95 dark:bg-[var(--surface-card)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-cta-gradient font-serif text-base font-bold leading-none text-white shadow-rose-button"
            >
              R
            </span>
            <div className="flex items-center gap-2 truncate">
              <span className="font-serif text-lg font-semibold text-[var(--plum-text)] sm:text-xl">
                Rose Data
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[var(--surface-rose-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--rose-primary)]">
                <ShieldCheck className="h-3 w-3" />
                Admin
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] text-[var(--plum-text)] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-[var(--rose-primary)]" />
              ) : (
                <Moon className="h-4 w-4 text-[var(--rose-primary)]" />
              )}
            </button>

            {isAuthenticated && (
              <>
                <button
                  type="button"
                  onClick={() => void loadAdminData()}
                  disabled={isRefreshing}
                  aria-label="Refresh admin data"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] text-[var(--plum-text)] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                >
                  <RefreshCw
                    className={`h-4 w-4 text-[var(--rose-primary)] ${
                      isRefreshing ? "animate-spin" : ""
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] px-3.5 py-2 text-xs font-semibold text-[var(--rose-muted)] shadow-rose-card transition-colors hover:text-[var(--plum-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            )}

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-cta-gradient px-4 py-2 text-xs font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span>Storefront</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {!authChecked ? (
          <div className="mx-auto max-w-md rounded-3xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-8 text-center shadow-rose-card">
            <p className="text-sm font-medium text-[var(--rose-muted)]">
              Verifying admin session...
            </p>
          </div>
        ) : !isAuthenticated ? (
          <section
            aria-labelledby="admin-login-heading"
            className="mx-auto mt-6 max-w-md rounded-3xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-6 shadow-rose-card sm:p-8"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--surface-rose-soft)] text-[var(--rose-primary)]">
                <Lock className="h-5 w-5" />
              </span>
              <div>
                <h1
                  id="admin-login-heading"
                  className="font-serif text-2xl font-semibold text-[var(--plum-text)]"
                >
                  Admin Sign In
                </h1>
                <p className="text-xs font-medium text-[var(--rose-muted)]">
                  Protected with signed HTTP-only session &amp; rate limiting
                </p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-[var(--plum-text)]"
                >
                  Admin Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter ADMIN_PASSWORD"
                    className="w-full rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-blush)] py-2.5 pl-4 pr-11 text-sm font-medium text-[var(--plum-text)] focus:border-[var(--rose-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--rose-muted)] hover:text-[var(--plum-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {authError && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#DC2626]/30 bg-[#FEE2E2]/60 px-3 py-2 text-xs font-semibold text-[#B91C1C] dark:bg-[#3F1518] dark:text-[#FCA5A5]"
                >
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full rounded-full bg-rose-cta-gradient px-5 py-3 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
              >
                {isLoggingIn ? "Signing in..." : "Unlock Admin Console"}
              </button>
            </form>
          </section>
        ) : (
          <>
            {/* KPI Overview Strip */}
            <section
              aria-label="Operations summary"
              className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
            >
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-4 shadow-rose-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--rose-muted)]">
                    Stock Wallet
                  </span>
                  <Wallet className="h-4 w-4 text-[var(--rose-primary)]" />
                </div>
                <p className="mt-2 font-sans text-xl font-bold text-[var(--plum-text)] tabular-slashed sm:text-2xl">
                  {stockWallet
                    ? `₵${Number(stockWallet.stock_balance_ghs.toFixed(2))}`
                    : "Not Linked"}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[var(--rose-muted)] tabular-slashed">
                  {stockWallet
                    ? `Profit: ₵${Number(stockWallet.earned_profit_ghs.toFixed(2))}`
                    : "Add BUNDLESERVER_API_KEY"}
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-4 shadow-rose-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--rose-muted)]">
                    Total Orders
                  </span>
                  <PackageCheck className="h-4 w-4 text-[var(--rose-primary)]" />
                </div>
                <p className="mt-2 font-sans text-xl font-bold text-[var(--plum-text)] tabular-slashed sm:text-2xl">
                  {kpiStats.total}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[var(--rose-muted)]">
                  Across MTN, Telecel &amp; AT
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-4 shadow-rose-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--rose-muted)]">
                    Delivered
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                </div>
                <p className="mt-2 font-sans text-xl font-bold text-[var(--plum-text)] tabular-slashed sm:text-2xl">
                  {kpiStats.delivered}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[var(--rose-muted)]">
                  Completed deliveries
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-4 shadow-rose-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--rose-muted)]">
                    Gross Sales
                  </span>
                  <TrendingUp className="h-4 w-4 text-[var(--rose-primary)]" />
                </div>
                <p className="mt-2 font-sans text-xl font-bold text-[var(--rose-primary)] tabular-slashed sm:text-2xl">
                  ₵{Number(kpiStats.revenue.toFixed(2))}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[var(--rose-muted)]">
                  Paid &amp; active orders
                </p>
              </div>
            </section>

            {/* Network Delivery Status Controls */}
            <section
              aria-labelledby="admin-network-status-heading"
              className="bg-petal-card rounded-3xl border border-[var(--border-soft)] p-6 shadow-rose-card sm:p-8"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-soft)] pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[var(--rose-primary)]">
                    Live Operations
                  </p>
                  <h1
                    id="admin-network-status-heading"
                    className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-[var(--plum-text)]"
                  >
                    Network Delivery Status
                  </h1>
                  <p className="mt-1.5 text-sm text-[var(--rose-muted)]">
                    Set live dispatch speed per network. Changes sync to
                    Supabase and storefront pills.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleResetStatuses}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] px-4 py-2 text-xs font-semibold text-[var(--plum-text)] shadow-rose-card transition-colors hover:bg-[var(--surface-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[var(--rose-primary)]" />
                  <span>Reset Defaults</span>
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                {NETWORKS.map((network) => {
                  const netMeta = NETWORK_META[network];
                  const currentStatus = networkStatuses[network];
                  const currentStatusMeta = NETWORK_STATUS_META[currentStatus];

                  return (
                    <div
                      key={network}
                      className={`rounded-2xl border p-5 shadow-rose-card ${netMeta.cardSurface} ${netMeta.cardBorder}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${netMeta.badgeBg} ${netMeta.badgeText} ${netMeta.badgeBorder}`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${netMeta.accentDot}`}
                          />
                          {netMeta.fullName}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${currentStatusMeta.pillClass}`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${currentStatusMeta.dotClass}`}
                          />
                          {currentStatusMeta.label}
                        </span>
                      </div>

                      <div
                        role="group"
                        aria-label={`${network} delivery speed`}
                        className="mt-5 grid grid-cols-3 gap-2"
                      >
                        {STATUS_OPTIONS.map((option) => {
                          const active = currentStatus === option;
                          const optionMeta = NETWORK_STATUS_META[option];
                          return (
                            <button
                              key={option}
                              type="button"
                              aria-pressed={active}
                              onClick={() => handleStatusChange(network, option)}
                              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap ${
                                active
                                  ? "border-[var(--rose-primary)] bg-[var(--surface-card)] text-[var(--plum-text)] shadow-rose-card"
                                  : "border-[var(--border-soft)] bg-[var(--surface-card)]/60 text-[var(--rose-muted)] hover:bg-[var(--surface-card)]"
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`h-2 w-2 rounded-full ${optionMeta.dotClass}`}
                              />
                              <span>{option}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Admin Announcements Publisher */}
            <section
              aria-labelledby="admin-announcements-heading"
              className="bg-petal-card rounded-3xl border border-[var(--border-soft)] p-6 shadow-rose-card sm:p-8"
            >
              <div className="border-b border-[var(--border-soft)] pb-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-[var(--rose-primary)]">
                  Storefront Broadcast
                </p>
                <h2
                  id="admin-announcements-heading"
                  className="mt-1 font-serif text-2xl font-semibold text-[var(--plum-text)]"
                >
                  Admin Announcements
                </h2>
                <p className="mt-1 text-xs font-medium text-[var(--rose-muted)]">
                  Messages published here appear in the Announcements toggle of
                  the customer notification bar.
                </p>
              </div>

              <form
                onSubmit={handlePublishAnnouncement}
                className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-12"
              >
                <div className="sm:col-span-7">
                  <label
                    htmlFor="ann-title"
                    className="block text-xs font-semibold text-[var(--plum-text)]"
                  >
                    Title
                  </label>
                  <input
                    id="ann-title"
                    type="text"
                    required
                    maxLength={80}
                    placeholder="e.g. Weekend MTN Bonus Live"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-blush)] px-3.5 py-2.5 text-sm font-medium text-[var(--plum-text)] placeholder:text-[var(--rose-muted)]/60 focus:border-[var(--rose-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                  />
                </div>

                <div className="sm:col-span-5">
                  <span className="block text-xs font-semibold text-[var(--plum-text)]">
                    Priority
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {(["info", "important"] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        aria-pressed={annPriority === level}
                        onClick={() => setAnnPriority(level)}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-semibold capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap ${
                          annPriority === level
                            ? "border-[var(--rose-primary)] bg-[var(--surface-rose-soft)] text-[var(--rose-primary)]"
                            : "border-[var(--border-soft)] bg-[var(--surface-card)] text-[var(--rose-muted)]"
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-12">
                  <label
                    htmlFor="ann-message"
                    className="block text-xs font-semibold text-[var(--plum-text)]"
                  >
                    Message
                  </label>
                  <textarea
                    id="ann-message"
                    rows={2}
                    required
                    maxLength={220}
                    placeholder="Share a live dispatch update, maintenance notice, or promo..."
                    value={annMessage}
                    onChange={(e) => setAnnMessage(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-blush)] px-3.5 py-2.5 text-sm font-medium text-[var(--plum-text)] placeholder:text-[var(--rose-muted)]/60 focus:border-[var(--rose-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                  />
                </div>

                <div className="sm:col-span-12">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-full bg-rose-cta-gradient px-5 py-2.5 text-xs font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap sm:text-sm"
                  >
                    <Megaphone className="h-4 w-4 shrink-0" />
                    <span>Publish Announcement</span>
                  </button>
                </div>
              </form>

              {announcements.length > 0 && (
                <div className="mt-6 space-y-2.5 border-t border-[var(--border-soft)] pt-5">
                  {announcements.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-4"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                              item.priority === "important"
                                ? "bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#3F1518] dark:text-[#FCA5A5]"
                                : "bg-[var(--surface-rose-soft)] text-[var(--rose-primary)]"
                            }`}
                          >
                            {item.priority === "important"
                              ? "Important"
                              : "Info"}
                          </span>
                          <p className="text-sm font-semibold text-[var(--plum-text)]">
                            {item.title}
                          </p>
                        </div>
                        <p className="mt-1 text-xs font-medium text-[var(--rose-muted)]">
                          {item.message}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteAnnouncement(item.id)}
                        aria-label={`Delete announcement ${item.title}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--bg-blush)] text-[var(--rose-muted)] transition-colors hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Order Management */}
            <section
              aria-labelledby="admin-orders-heading"
              className="rounded-3xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-5 shadow-rose-card sm:p-7"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-soft)] pb-4 md:flex-row md:items-end">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[var(--rose-primary)]">
                    Fulfillment
                  </p>
                  <h2
                    id="admin-orders-heading"
                    className="mt-1 font-serif text-2xl font-semibold text-[var(--plum-text)]"
                  >
                    Order Management
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-[200px] flex-1 sm:flex-initial">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--rose-muted)]" />
                    <input
                      type="text"
                      aria-label="Filter orders"
                      placeholder="Search code or phone..."
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      className="w-full rounded-full border border-[var(--border-soft)] bg-[var(--bg-blush)] py-1.5 pl-8 pr-3 text-xs font-medium text-[var(--plum-text)] tabular-slashed focus:border-[var(--rose-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                    />
                  </div>

                  <select
                    aria-label="Filter by network"
                    value={networkFilter}
                    onChange={(e) =>
                      setNetworkFilter(e.target.value as "All" | NetworkId)
                    }
                    className="rounded-full border border-[var(--border-soft)] bg-[var(--bg-blush)] px-3 py-1.5 text-xs font-semibold text-[var(--plum-text)] focus:border-[var(--rose-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                  >
                    <option value="All">All Networks</option>
                    <option value="MTN">MTN</option>
                    <option value="Telecel">Telecel</option>
                    <option value="AT">AT</option>
                  </select>

                  <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-full border border-[var(--border-soft)] bg-[var(--bg-blush)] px-3 py-1.5 text-xs font-semibold capitalize text-[var(--plum-text)] focus:border-[var(--rose-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                  >
                    <option value="All">All Statuses</option>
                    {ORDER_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Mobile Order Cards */}
              <div className="mt-4 space-y-3 md:hidden">
                {filteredOrders.map((order) => {
                  const netMeta = NETWORK_META[order.network];
                  return (
                    <div
                      key={order.trackingCode}
                      className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-blush)] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-soft)]/70 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[var(--plum-text)] tabular-slashed">
                            {order.trackingCode}
                          </span>
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${netMeta.badgeBg} ${netMeta.badgeText} ${netMeta.badgeBorder}`}
                          >
                            {order.network}
                          </span>
                        </div>
                        <span className="font-sans text-sm font-bold text-[var(--rose-primary)] tabular-slashed">
                          ₵{Number(order.priceGhs.toFixed(2))}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[var(--plum-text)] tabular-slashed">
                          {order.bundleVolume}
                        </span>
                        <span className="truncate font-medium text-[var(--rose-muted)] tabular-slashed">
                          {order.recipientName
                            ? `${order.recipientName} (${order.phoneNumber})`
                            : order.phoneNumber}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <select
                          aria-label={`Status for ${order.trackingCode}`}
                          value={order.status}
                          onChange={(e) =>
                            void handleOrderStatusUpdate(
                              order.trackingCode,
                              e.target.value as AdminOrder["status"]
                            )
                          }
                          className="rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-semibold capitalize text-[var(--rose-primary)] focus:border-[var(--rose-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                        >
                          {ORDER_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={retryingCode === order.trackingCode}
                          onClick={() =>
                            void handleRetryDispatch(order.trackingCode)
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] px-3 py-1 text-xs font-semibold text-[var(--plum-text)] transition-colors hover:bg-[var(--surface-tint)] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
                        >
                          <RefreshCw
                            className={`h-3 w-3 text-[var(--rose-primary)] ${
                              retryingCode === order.trackingCode
                                ? "animate-spin"
                                : ""
                            }`}
                          />
                          <span>Dispatch</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Order Table */}
              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-soft)] text-xs font-semibold text-[var(--rose-muted)]">
                      <th className="pb-3 pr-4">Tracking</th>
                      <th className="pb-3 pr-4">Bundle</th>
                      <th className="pb-3 pr-4">Recipient</th>
                      <th className="pb-3 pr-4">Amount</th>
                      <th className="pb-3 pr-4">Status</th>
                      <th className="pb-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-soft)]/70">
                    {filteredOrders.map((order) => {
                      const netMeta = NETWORK_META[order.network];
                      return (
                        <tr key={order.trackingCode}>
                          <td className="py-3 pr-4 font-mono text-xs font-bold text-[var(--plum-text)] tabular-slashed">
                            {order.trackingCode}
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`mr-2 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${netMeta.badgeBg} ${netMeta.badgeText} ${netMeta.badgeBorder}`}
                            >
                              {order.network}
                            </span>
                            <span className="text-xs font-semibold text-[var(--plum-text)] tabular-slashed">
                              {order.bundleVolume}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-xs font-medium text-[var(--rose-muted)] tabular-slashed">
                            {order.recipientName
                              ? `${order.recipientName} (${order.phoneNumber})`
                              : order.phoneNumber}
                          </td>
                          <td className="py-3 pr-4 text-xs font-bold text-[var(--plum-text)] tabular-slashed">
                            ₵{Number(order.priceGhs.toFixed(2))}
                          </td>
                          <td className="py-3 pr-4">
                            <select
                              aria-label={`Status for ${order.trackingCode}`}
                              value={order.status}
                              onChange={(e) =>
                                void handleOrderStatusUpdate(
                                  order.trackingCode,
                                  e.target.value as AdminOrder["status"]
                                )
                              }
                              className="rounded-full border border-[var(--border-soft)] bg-[var(--bg-blush)] px-2.5 py-1 text-xs font-semibold capitalize text-[var(--rose-primary)] focus:border-[var(--rose-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                            >
                              {ORDER_STATUS_OPTIONS.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              disabled={retryingCode === order.trackingCode}
                              onClick={() =>
                                void handleRetryDispatch(order.trackingCode)
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] bg-[var(--bg-blush)] px-3 py-1 text-xs font-semibold text-[var(--plum-text)] transition-colors hover:bg-[var(--surface-tint)] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
                            >
                              <RefreshCw
                                className={`h-3 w-3 text-[var(--rose-primary)] ${
                                  retryingCode === order.trackingCode
                                    ? "animate-spin"
                                    : ""
                                }`}
                              />
                              <span>Dispatch</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}