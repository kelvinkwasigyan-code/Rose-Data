"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sun,
  X,
} from "lucide-react";

interface NavbarProps {
  orderCount: number;
  unreadAlertCount: number;
  isDark: boolean;
  isMenuOpen: boolean;
  onToggleTheme: () => void;
  onOpenNotifications: () => void;
  onOpenOrders: () => void;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
}

export function Navbar({
  orderCount,
  unreadAlertCount,
  isDark,
  isMenuOpen,
  onToggleTheme,
  onOpenNotifications,
  onOpenOrders,
  onToggleMenu,
  onCloseMenu,
}: NavbarProps) {
  useEffect(() => {
    if (!isMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMenu();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen, onCloseMenu]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-[var(--border-soft)]/80 bg-white/95 dark:bg-[var(--surface-card)]/95 backdrop-blur-md transition-colors duration-200">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <a
            href="#"
            className="group flex min-w-0 items-center gap-2.5 rounded-full py-1 pr-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border-soft)] bg-white p-0.5 shadow-rose-card transition-transform duration-200 group-hover:scale-105"
            >
              <Image
                src="/rose-logo.png"
                alt=""
                width={32}
                height={32}
                className="h-full w-full object-contain"
              />
            </span>
            <span className="truncate font-serif text-xl font-semibold tracking-tight text-[var(--plum-text)]">
              Rose Data
            </span>
          </a>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Cart / All Orders link */}
            <Link
              href="/orders"
              onClick={onOpenOrders}
              aria-label={`View all orders (${orderCount} unread)`}
              className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] text-[var(--plum-text)] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
            >
              <ShoppingCart className="h-4 w-4 text-[var(--rose-primary)]" />
              {orderCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--rose-primary)] px-1 text-[10px] font-bold leading-none text-white tabular-slashed">
                  {orderCount}
                </span>
              )}
            </Link>

            {/* Notification Bell */}
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={`Open notifications (${unreadAlertCount} unread)`}
              className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] text-[var(--plum-text)] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
            >
              <Bell className="h-4 w-4 text-[var(--rose-primary)]" />
              {unreadAlertCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--rose-primary)] px-1 text-[10px] font-bold leading-none text-white tabular-slashed">
                  {unreadAlertCount}
                </span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={isDark}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] text-[var(--plum-text)] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-[var(--rose-primary)]" />
              ) : (
                <Moon className="h-4 w-4 text-[var(--rose-primary)]" />
              )}
            </button>

            {/* Hamburger menu button */}
            <button
              type="button"
              onClick={onToggleMenu}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              aria-controls="rose-nav-drawer"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] text-[var(--plum-text)] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
            >
              {isMenuOpen ? (
                <X className="h-4 w-4 text-[var(--rose-primary)]" />
              ) : (
                <Menu className="h-4 w-4 text-[var(--plum-text)]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hamburger Menu Overlay & Drawer */}
      <div
        id="rose-nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-hidden={!isMenuOpen}
        aria-label="Site navigation"
        className={`fixed inset-0 z-50 flex justify-end transition-[opacity,visibility] duration-300 ease-out ${
          isMenuOpen
            ? "visible opacity-100 pointer-events-auto"
            : "invisible opacity-0 pointer-events-none"
        }`}
      >
        {/* Backdrop */}
        <div
          aria-hidden="true"
          onClick={onCloseMenu}
          className={`fixed inset-0 bg-[#160C10]/45 backdrop-blur-xs transition-opacity duration-300 ${
            isMenuOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Slide-in Drawer */}
        <nav
          className={`relative z-10 flex h-full w-full max-w-xs flex-col justify-between overflow-y-auto border-l border-[var(--border-soft)] bg-[var(--bg-blush)] p-6 pb-8 shadow-rose-sheet transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
            <div>
              <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-4">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-[var(--border-soft)] bg-white p-0.5 shadow-rose-card"
                  >
                    <Image
                      src="/rose-logo.png"
                      alt=""
                      width={28}
                      height={28}
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <span className="font-serif text-lg font-semibold text-[var(--plum-text)]">
                    Rose Data
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onCloseMenu}
                  aria-label="Close navigation menu"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] text-[var(--rose-muted)] transition-colors hover:bg-[var(--surface-tint)] hover:text-[var(--plum-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-6 space-y-2.5">
                <a
                  href="#bundles"
                  onClick={onCloseMenu}
                  className="flex items-center justify-between rounded-2xl bg-rose-cta-gradient px-4 py-3.5 text-sm font-semibold text-white shadow-rose-button transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
                >
                  <span className="flex items-center gap-2.5">
                    <ShoppingBag className="h-4 w-4 shrink-0" />
                    <span>Shop Bundles</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </a>

                <a
                  href="#tracker"
                  onClick={onCloseMenu}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] px-4 py-3 text-sm font-semibold text-[var(--plum-text)] shadow-rose-card transition-colors hover:bg-[var(--surface-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
                >
                  <span className="flex items-center gap-2.5">
                    <Search className="h-4 w-4 shrink-0 text-[var(--rose-primary)]" />
                    <span>Track Order</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--rose-muted)]" />
                </a>

                <Link
                  href="/orders"
                  onClick={() => {
                    onOpenOrders();
                    onCloseMenu();
                  }}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] px-4 py-3 text-sm font-semibold text-[var(--plum-text)] shadow-rose-card transition-colors hover:bg-[var(--surface-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
                >
                  <span className="flex items-center gap-2.5">
                    <ShoppingCart className="h-4 w-4 shrink-0 text-[var(--rose-primary)]" />
                    <span>All Orders</span>
                  </span>
                  {orderCount > 0 && (
                    <span className="rounded-full bg-[var(--surface-rose-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--rose-primary)] tabular-slashed">
                      {orderCount}
                    </span>
                  )}
                </Link>
              </div>
            </div>

            <div className="border-t border-[var(--border-soft)] pt-4">
              <p className="text-xs font-medium text-[var(--rose-muted)]">
                MTN • Telecel • AT — Instant Ghana Data Delivery
              </p>
            </div>
          </nav>
      </div>
    </>
  );
}