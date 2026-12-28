"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Plus,
  Radio,
  Settings,
  ShoppingBag,
  X,
} from "lucide-react";
import {
  AdminAnnouncementModal,
  AdminProfileModal,
  type AdminProfileState,
  ManualDispatchModal,
} from "./AdminModals";

interface NavBadges {
  totalOrders: number;
  awaitingCount: number;
  webhooksCount: number;
}

const DEFAULT_PROFILE: AdminProfileState = {
  displayName: "Rose Operations",
  avatarColor: "#D64572",
};

export function AdminShell({
  actorEmail,
  basePath,
  children,
}: {
  actorEmail: string;
  basePath: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [announceOpen, setAnnounceOpen] = useState(false);
  const [profile, setProfile] = useState<AdminProfileState>(DEFAULT_PROFILE);
  const [badges, setBadges] = useState<NavBadges>({
    totalOrders: 0,
    awaitingCount: 0,
    webhooksCount: 0,
  });
  const [dispatchLocked, setDispatchLocked] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem("rose_admin_profile");
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AdminProfileState>;
          setProfile({
            displayName: parsed.displayName || DEFAULT_PROFILE.displayName,
            avatarColor: parsed.avatarColor || DEFAULT_PROFILE.avatarColor,
          });
        }
      } catch {
        // Ignore storage errors
      }
    });
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          json: {
            badges?: NavBadges;
            health?: { dispatchLocked?: boolean };
          } | null
        ) => {
          if (!active || !json) return;
          if (json.badges) setBadges(json.badges);
          if (json.health?.dispatchLocked !== undefined) {
            setDispatchLocked(json.health.dispatchLocked);
          }
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const navItems: {
    href: string;
    label: string;
    icon: typeof LayoutDashboard;
    exact?: boolean;
    badge?: number;
    alertBadge?: boolean;
  }[] = [
    { href: basePath, label: "Overview", icon: LayoutDashboard, exact: true },
    {
      href: `${basePath}/orders`,
      label: "Orders",
      icon: ShoppingBag,
      badge: badges.awaitingCount > 0 ? badges.awaitingCount : badges.totalOrders,
      alertBadge: badges.awaitingCount > 0,
    },
    { href: `${basePath}/bundles`, label: "Pricing", icon: Package },
    { href: `${basePath}/storefront`, label: "Storefront", icon: Radio },
    { href: `${basePath}/settings`, label: "Settings", icon: Settings },
  ];

  const isActive = (href: string, exact?: boolean) => {
    if (exact) {
      return pathname === href || pathname === "/admin";
    }
    const suffix = href.slice(basePath.length);
    if (suffix === "/settings") {
      return (
        pathname.startsWith(href) ||
        pathname.startsWith("/admin/settings") ||
        pathname.includes("/webhooks") ||
        pathname.includes("/audit") ||
        pathname.includes("/security")
      );
    }
    return pathname.startsWith(href) || pathname.startsWith(`/admin${suffix}`);
  };

  const handleSignOut = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" }).catch(() => {});
    router.replace(`${basePath}/login`);
    router.refresh();
  };

  const saveProfile = (next: AdminProfileState) => {
    setProfile(next);
    try {
      localStorage.setItem("rose_admin_profile", JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const initials = (profile.displayName || actorEmail || "R")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      style={
        { "--admin-accent": profile.avatarColor } as React.CSSProperties
      }
      className="admin-theme-root flex min-h-svh w-full overflow-x-clip bg-[#FFF7F9] text-[#2E1A22]"
    >
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col justify-between border-r border-[#F3DCE3] bg-white transition-all duration-200 lg:flex ${
          sidebarCollapsed ? "w-20 p-3" : "w-64 p-5"
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 pb-4">
            <Link
              href={basePath}
              className="flex min-w-0 items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-cta-gradient font-serif text-base font-bold text-white shadow-rose-button"
              >
                R
              </span>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <span className="block truncate font-serif text-lg font-semibold leading-tight text-[#2E1A22]">
                    Rose Data
                  </span>
                  <span className="block text-xs font-medium text-[#7A5965]">
                    Operations
                  </span>
                </div>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={
                sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
              }
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965] hover:text-[#2E1A22] focus-visible:outline-2 focus-visible:outline-[#D64572]"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="h-3.5 w-3.5" />
              ) : (
                <ChevronLeft className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <nav
            aria-label="Admin sidebar navigation"
            className="mt-2 space-y-1.5 border-t border-[#F3DCE3] pt-4"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={`flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap ${
                    active
                      ? "bg-rose-cta-gradient text-white shadow-rose-button"
                      : "text-[#7A5965] hover:bg-[#FFF0F4] hover:text-[#2E1A22]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </span>
                  {!sidebarCollapsed &&
                    item.badge !== undefined &&
                    item.badge > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-slashed ${
                          active
                            ? "bg-white/25 text-white"
                            : item.alertBadge
                              ? "bg-[#FEE2E2] text-[#B91C1C]"
                              : "bg-[#FFF0F4] text-[#D64572]"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-[#F3DCE3] pt-4">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-semibold text-[#2E1A22] transition-colors hover:bg-[#FFF0F4] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-[#D64572]" />
            {!sidebarCollapsed && <span>Storefront</span>}
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#F3DCE3] bg-white px-3 py-2 text-xs font-semibold text-[#7A5965] transition-colors hover:text-[#2E1A22] whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0 text-[#D64572]" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 border-b border-[#F3DCE3] bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <Link href={basePath} className="flex items-center gap-2 lg:hidden">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-cta-gradient font-serif text-sm font-bold text-white shadow-rose-button"
                >
                  R
                </span>
                <span className="font-serif text-lg font-semibold text-[#2E1A22]">
                  Rose Ops
                </span>
              </Link>

              <span
                className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold sm:inline-flex ${
                  dispatchLocked
                    ? "border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]"
                    : "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    dispatchLocked ? "bg-[#DC2626]" : "bg-[#10B981]"
                  }`}
                />
                {dispatchLocked
                  ? "Dispatch Locked"
                  : "Bundle Server Online"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDispatchOpen(true)}
                className="inline-flex items-center gap-1 rounded-full bg-rose-cta-gradient px-3.5 py-1.5 text-xs font-semibold text-white shadow-rose-button transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Dispatch</span>
              </button>

              <button
                type="button"
                onClick={() => setAnnounceOpen(true)}
                className="hidden items-center gap-1 rounded-full border border-[#F3DCE3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2E1A22] hover:bg-[#FFF7F9] sm:inline-flex whitespace-nowrap"
              >
                <Megaphone className="h-3.5 w-3.5 text-[#D64572]" />
                <span>Announce</span>
              </button>

              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                aria-label="Open admin profile"
                className="hidden items-center gap-2 rounded-full border border-[#F3DCE3] bg-[#FFF7F9] py-1 pl-1 pr-2.5 text-xs font-semibold text-[#2E1A22] hover:bg-[#FFF0F4] lg:flex"
              >
                <span
                  style={{ backgroundColor: profile.avatarColor }}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                >
                  {initials}
                </span>
                <span className="hidden max-w-28 truncate sm:inline">
                  {profile.displayName}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open more admin tabs"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#F3DCE3] bg-white text-[#2E1A22] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Desktop Segmented Tab Bar */}
          <div className="hidden border-t border-[#F3DCE3]/70 bg-[#FFF7F9]/80 px-4 py-2 lg:block">
            <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto">
              {navItems.map((item) => {
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? "bg-white text-[#D64572] shadow-rose-card ring-1 ring-[#F3DCE3]"
                        : "text-[#7A5965] hover:text-[#2E1A22]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-slashed ${
                          item.alertBadge
                            ? "bg-[#FEE2E2] text-[#B91C1C]"
                            : "bg-[#FFF0F4] text-[#D64572]"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-7">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile admin navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#F3DCE3] bg-white/95 px-1 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold ${
                active ? "text-[#D64572]" : "text-[#7A5965]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`absolute right-2.5 top-0.5 rounded-full px-1 text-[10px] font-bold tabular-slashed ${
                    item.alertBadge
                      ? "bg-[#DC2626] text-white"
                      : "bg-[#FFF0F4] text-[#D64572]"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Mobile Slide-Out Drawer */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="More admin sections"
          className="fixed inset-0 z-50 flex justify-end lg:hidden"
        >
          <div
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-[#2E1A22]/40 backdrop-blur-xs"
          />
          <div className="relative z-10 flex h-svh w-72 flex-col justify-between border-l border-[#F3DCE3] bg-white p-5 shadow-rose-sheet">
            <div>
              <div className="flex items-center justify-between border-b border-[#F3DCE3] pb-4">
                <span className="font-serif text-lg font-semibold text-[#2E1A22]">
                  Operations Menu
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setProfileOpen(true);
                }}
                className="mt-4 flex w-full items-center gap-3 rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] p-3 text-left transition-colors hover:bg-[#FFF0F4]"
              >
                <span
                  style={{ backgroundColor: profile.avatarColor }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-rose-button"
                >
                  {initials}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#2E1A22]">
                    {profile.displayName}
                  </p>
                  <p className="truncate text-xs font-medium text-[#7A5965]">
                    Edit profile &amp; accent color
                  </p>
                </div>
              </button>

              <div className="mt-4 space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href, item.exact);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap ${
                        active
                          ? "bg-rose-cta-gradient text-white shadow-rose-button"
                          : "text-[#7A5965] hover:bg-[#FFF0F4] hover:text-[#2E1A22]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="rounded-full bg-[#FFF0F4] px-2 py-0.5 text-xs font-bold text-[#D64572] tabular-slashed">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setAnnounceOpen(true);
                }}
                className="mt-4 flex w-full items-center gap-2 rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2.5 text-sm font-semibold text-[#2E1A22] whitespace-nowrap"
              >
                <Megaphone className="h-4 w-4 text-[#D64572]" />
                <span>Broadcast Notice</span>
              </button>
            </div>

            <div className="space-y-2 border-t border-[#F3DCE3] pt-4">
              <Link
                href="/"
                className="flex w-full items-center gap-2 rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-semibold text-[#2E1A22] whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#D64572]" />
                <span>Back to Storefront</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2 rounded-xl border border-[#F3DCE3] bg-white px-3 py-2 text-xs font-semibold text-[#7A5965] whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5 text-[#D64572]" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Built-In Modals */}
      <AdminProfileModal
        open={profileOpen}
        actorEmail={actorEmail}
        profile={profile}
        onSave={saveProfile}
        onClose={() => setProfileOpen(false)}
      />
      <ManualDispatchModal
        open={dispatchOpen}
        onClose={() => setDispatchOpen(false)}
        onDispatched={() => router.refresh()}
      />
      <AdminAnnouncementModal
        open={announceOpen}
        onClose={() => setAnnounceOpen(false)}
        onPublished={() => router.refresh()}
      />
    </div>
  );
}
