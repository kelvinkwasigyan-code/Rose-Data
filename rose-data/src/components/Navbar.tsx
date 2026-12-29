"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { PwaInstallPrompt } from "./PwaInstallPrompt";
import {
  ArrowRight,
  Bell,
  Check,
  Menu,
  Moon,
  Palette,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sun,
  X,
} from "lucide-react";

const STOREFRONT_ACCENTS = [
  { name: "Rose", hex: "#D64572" },
  { name: "Berry", hex: "#BE185D" },
  { name: "Plum", hex: "#7E22CE" },
  { name: "Indigo", hex: "#4F46E5" },
  { name: "Ocean", hex: "#0284C7" },
  { name: "Emerald", hex: "#059669" },
  { name: "Amber", hex: "#D97706" },
  { name: "Coral", hex: "#EA580C" },
];

interface NavbarProps {
  orderCount: number;
  unreadAlertCount: number;
  isDark: boolean;
  accentColor: string;
  isMenuOpen: boolean;
  onSetThemeMode: (dark: boolean) => void;
  onSelectAccentColor: (hex: string) => void;
  onOpenNotifications: () => void;
  onOpenOrders: () => void;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
}

export function Navbar({
  orderCount,
  unreadAlertCount,
  isDark,
  accentColor,
  isMenuOpen,
  onSetThemeMode,
  onSelectAccentColor,
  onOpenNotifications,
  onOpenOrders,
  onToggleMenu,
  onCloseMenu,
}: NavbarProps) {
  const [themeOpen, setThemeOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!themeOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (
        themeMenuRef.current &&
        !themeMenuRef.current.contains(e.target as Node)
      ) {
        setThemeOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setThemeOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [themeOpen]);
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
        <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <a
            href="#"
            className="group flex min-w-0 items-center gap-2.5 rounded-full py-1 pr-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
          >
            <Image
              src="/rose-logo.png"
              alt=""
              width={44}
              height={44}
              className="h-11 w-11 shrink-0 rounded-xl object-contain transition-transform duration-200 group-hover:scale-105"
            />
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

            {/* Theme & Accent Popover */}
            <div ref={themeMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setThemeOpen((prev) => !prev)}
                aria-label="Appearance: theme and accent color"
                aria-expanded={themeOpen}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] text-[var(--plum-text)] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
              >
                {isDark ? (
                  <Sun className="h-4 w-4 text-[var(--rose-primary)]" />
                ) : (
                  <Moon className="h-4 w-4 text-[var(--rose-primary)]" />
                )}
              </button>

              {themeOpen && (
                <div
                  role="dialog"
                  aria-label="Theme and accent color picker"
                  className="absolute -right-12 top-full z-50 mt-2.5 w-64 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-3.5 shadow-rose-sheet sm:right-0"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--rose-muted)]">
                    Mode
                  </p>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-blush)] p-1">
                    <button
                      type="button"
                      onClick={() => onSetThemeMode(false)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        !isDark
                          ? "bg-rose-cta-gradient text-white shadow-rose-button"
                          : "text-[var(--rose-muted)] hover:text-[var(--plum-text)]"
                      }`}
                    >
                      <Sun className="h-3.5 w-3.5" />
                      <span>Light</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetThemeMode(true)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isDark
                          ? "bg-rose-cta-gradient text-white shadow-rose-button"
                          : "text-[var(--rose-muted)] hover:text-[var(--plum-text)]"
                      }`}
                    >
                      <Moon className="h-3.5 w-3.5" />
                      <span>Dark</span>
                    </button>
                  </div>

                  <div className="mt-3 flex items-center gap-1.5">
                    <Palette className="h-3.5 w-3.5 text-[var(--rose-primary)]" />
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--rose-muted)]">
                      Accent Color
                    </p>
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {STOREFRONT_ACCENTS.map((c) => {
                      const active =
                        accentColor.toUpperCase() === c.hex.toUpperCase();
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          title={c.name}
                          aria-label={`Select ${c.name} accent color`}
                          aria-pressed={active}
                          onClick={() => onSelectAccentColor(c.hex)}
                          style={{ backgroundColor: c.hex }}
                          className={`flex h-9 w-full items-center justify-center rounded-xl transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] ${
                            active
                              ? "ring-2 ring-[var(--plum-text)] ring-offset-2 ring-offset-[var(--surface-card)]"
                              : ""
                          }`}
                        >
                          {active && (
                            <Check className="h-4 w-4 text-white drop-shadow-xs" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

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
          <PwaInstallPrompt />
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
                  <Image
                    src="/rose-logo.png"
                    alt=""
                    width={40}
                    height={40}
                    className="h-10 w-10 shrink-0 rounded-xl object-contain"
                  />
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