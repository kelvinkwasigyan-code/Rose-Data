"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Radio,
  Settings,
  ShoppingBag,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/bundles", label: "Bundles & Promos", icon: Package },
  { href: "/admin/storefront", label: "Storefront & Controls", icon: Radio },
  { href: "/admin/settings", label: "Settings & Alerts", icon: Settings },
];

export function AdminShell({
  actorEmail,
  children,
}: {
  actorEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleSignOut = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" }).catch(() => {});
    router.replace("/admin/login");
    router.refresh();
  };

  const renderLinks = (onNavigate?: () => void) => (
    <nav aria-label="Admin navigation" className="space-y-1.5">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap ${
              active
                ? "bg-rose-cta-gradient text-white shadow-rose-button"
                : "text-[#7A5965] hover:bg-[#FFF0F4] hover:text-[#2E1A22]"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-svh w-full overflow-x-clip bg-[#FFF7F9] text-[#2E1A22]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#F3DCE3] bg-white p-5 lg:flex">
        <div>
          <Link
            href="/admin"
            className="flex items-center gap-2.5 rounded-full pb-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-cta-gradient font-serif text-base font-bold text-white shadow-rose-button"
            >
              R
            </span>
            <div>
              <span className="block font-serif text-lg font-semibold leading-tight text-[#2E1A22]">
                Rose Data
              </span>
              <span className="text-xs font-medium text-[#7A5965]">
                Admin Portal
              </span>
            </div>
          </Link>

          <div className="mt-2 border-t border-[#F3DCE3] pt-4">
            {renderLinks()}
          </div>
        </div>

        <div className="space-y-2 border-t border-[#F3DCE3] pt-4">
          <p className="truncate px-2 text-xs font-medium text-[#7A5965]">
            {actorEmail}
          </p>
          <Link
            href="/"
            className="flex items-center gap-2 rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-semibold text-[#2E1A22] transition-colors hover:bg-[#FFF0F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#D64572]" />
            <span>Back to Storefront</span>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-xl border border-[#F3DCE3] bg-white px-3 py-2 text-xs font-semibold text-[#7A5965] transition-colors hover:text-[#2E1A22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5 text-[#D64572]" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#F3DCE3] bg-white/95 px-4 backdrop-blur-md lg:hidden">
          <Link href="/admin" className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-cta-gradient font-serif text-sm font-bold text-white shadow-rose-button"
            >
              R
            </span>
            <span className="font-serif text-lg font-semibold text-[#2E1A22]">
              Rose Data
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-1.5 text-xs font-semibold text-[#2E1A22] whitespace-nowrap"
            >
              Storefront
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#F3DCE3] bg-white text-[#2E1A22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation drawer"
          className="fixed inset-0 z-50 flex justify-end lg:hidden"
        >
          <div
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-[#2E1A22]/40 backdrop-blur-xs transition-opacity duration-200"
          />
          <div className="relative z-10 flex h-svh w-72 flex-col justify-between border-l border-[#F3DCE3] bg-white p-5 shadow-rose-sheet">
            <div>
              <div className="flex items-center justify-between border-b border-[#F3DCE3] pb-4">
                <span className="font-serif text-lg font-semibold text-[#2E1A22]">
                  Admin Menu
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close admin menu"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4">
                {renderLinks(() => setDrawerOpen(false))}
              </div>
            </div>

            <div className="space-y-2 border-t border-[#F3DCE3] pt-4">
              <p className="truncate text-xs font-medium text-[#7A5965]">
                {actorEmail}
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2 rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-semibold text-[#2E1A22] whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5 text-[#D64572]" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}