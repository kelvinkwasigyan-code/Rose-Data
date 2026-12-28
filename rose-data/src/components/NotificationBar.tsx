"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCheck, Megaphone, PackageCheck, X } from "lucide-react";
import type { AdminAnnouncement, OrderNotification } from "@/data/bundles";
import { PushSubscribeButton } from "./PushSubscribeButton";

interface NotificationBarProps {
  isOpen: boolean;
  notifications: OrderNotification[];
  announcements: AdminAnnouncement[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onSelectOrder: (trackingCode: string) => void;
}

type BarTab = "notifications" | "announcements";

export function NotificationBar({
  isOpen,
  notifications,
  announcements,
  onClose,
  onMarkAllRead,
  onSelectOrder,
}: NotificationBarProps) {
  const [activeTab, setActiveTab] = useState<BarTab>("notifications");

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      id="rose-notification-bar"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications and announcements"
      className="fixed inset-0 z-50 flex justify-end"
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#160C10]/45 backdrop-blur-xs transition-opacity duration-200"
      />

      {/* Slide-over Bar */}
      <aside className="relative z-10 flex h-svh w-full max-w-sm flex-col border-l border-[var(--border-soft)] bg-[var(--bg-blush)] p-5 shadow-rose-sheet sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-soft)] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-rose-soft)] text-[var(--rose-primary)]">
              <Bell className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-semibold text-[var(--plum-text)]">
                Alerts
              </h2>
              <p className="text-xs font-medium text-[var(--rose-muted)]">
                Order updates &amp; admin notices
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-card)] text-[var(--rose-muted)] transition-colors hover:bg-[var(--surface-tint)] hover:text-[var(--plum-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Separate Notification / Announcement Toggle */}
        <div
          role="tablist"
          aria-label="Switch between order notifications and admin announcements"
          className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-1 shadow-rose-card"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "notifications"}
            onClick={() => setActiveTab("notifications")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap ${
              activeTab === "notifications"
                ? "bg-rose-cta-gradient text-white shadow-rose-button"
                : "text-[var(--rose-muted)] hover:bg-[var(--surface-tint)] hover:text-[var(--plum-text)]"
            }`}
          >
            <Bell className="h-3.5 w-3.5 shrink-0" />
            <span>Notifications</span>
            {unreadCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-slashed ${
                  activeTab === "notifications"
                    ? "bg-white/25 text-white"
                    : "bg-[var(--surface-rose-soft)] text-[var(--rose-primary)]"
                }`}
              >
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "announcements"}
            onClick={() => setActiveTab("announcements")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap ${
              activeTab === "announcements"
                ? "bg-rose-cta-gradient text-white shadow-rose-button"
                : "text-[var(--rose-muted)] hover:bg-[var(--surface-tint)] hover:text-[var(--plum-text)]"
            }`}
          >
            <Megaphone className="h-3.5 w-3.5 shrink-0" />
            <span>Announcements</span>
            {announcements.length > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-slashed ${
                  activeTab === "announcements"
                    ? "bg-white/25 text-white"
                    : "bg-[var(--surface-rose-soft)] text-[var(--rose-primary)]"
                }`}
              >
                {announcements.length}
              </span>
            )}
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] px-3 py-2">
          <span className="text-[11px] font-medium text-[var(--rose-muted)]">
            Get instant order &amp; announcement alerts
          </span>
          <PushSubscribeButton role="customer" label="Push Alerts" />
        </div>

        {/* Tab Content */}
        <div className="mt-4 flex-1 overflow-y-auto pr-1">
          {activeTab === "notifications" ? (
            <div>
              {unreadCount > 0 && (
                <div className="mb-3 flex justify-end">
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--rose-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] whitespace-nowrap"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    <span>Mark all read</span>
                  </button>
                </div>
              )}

              {notifications.length > 0 ? (
                <div className="space-y-3">
                  {notifications.map((notif) => (
                    <button
                      key={notif.id}
                      type="button"
                      onClick={() => onSelectOrder(notif.trackingCode)}
                      className={`w-full rounded-2xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] ${
                        notif.read
                          ? "border-[var(--border-soft)] bg-[var(--surface-card)]/80"
                          : "border-[var(--rose-primary)]/40 bg-[var(--surface-card)] shadow-rose-card"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <PackageCheck className="h-4 w-4 shrink-0 text-[var(--rose-primary)]" />
                          <p className="text-sm font-semibold text-[var(--plum-text)] tabular-slashed">
                            {notif.title}
                          </p>
                        </div>
                        {!notif.read && (
                          <span
                            aria-label="Unread"
                            className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--rose-primary)]"
                          />
                        )}
                      </div>
                      <p className="mt-1.5 text-xs font-medium leading-relaxed text-[var(--rose-muted)] tabular-slashed">
                        {notif.message}
                      </p>
                      <p className="mt-2 text-xs font-medium text-[var(--rose-primary)]">
                        {notif.createdAt} • Tap to track
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-[var(--surface-card)] px-4 py-10 text-center">
                  <Bell className="mx-auto h-7 w-7 text-[var(--rose-primary)]/60" />
                  <p className="mt-2.5 text-sm font-semibold text-[var(--plum-text)]">
                    No order alerts yet
                  </p>
                  <p className="mt-1 text-xs font-medium text-[var(--rose-muted)]">
                    Your order confirmations and dispatch updates will appear
                    here.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div>
              {announcements.length > 0 ? (
                <div className="space-y-3">
                  {announcements.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-4 shadow-rose-card"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            item.priority === "important"
                              ? "bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#3F1518] dark:text-[#FCA5A5]"
                              : "bg-[var(--surface-rose-soft)] text-[var(--rose-primary)]"
                          }`}
                        >
                          <Megaphone className="h-3 w-3" />
                          {item.priority === "important"
                            ? "Important"
                            : "Admin Notice"}
                        </span>
                        <span className="text-xs font-medium text-[var(--rose-muted)]">
                          {item.createdAt}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-sm font-semibold text-[var(--plum-text)]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs font-medium leading-relaxed text-[var(--rose-muted)]">
                        {item.message}
                      </p>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[var(--border-soft)] bg-[var(--surface-card)] px-4 py-10 text-center">
                  <Megaphone className="mx-auto h-7 w-7 text-[var(--rose-primary)]/60" />
                  <p className="mt-2.5 text-sm font-semibold text-[var(--plum-text)]">
                    No announcements
                  </p>
                  <p className="mt-1 text-xs font-medium text-[var(--rose-muted)]">
                    Admin updates published from /admin will appear here.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}