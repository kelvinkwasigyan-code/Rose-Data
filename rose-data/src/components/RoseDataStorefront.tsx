"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  addOrderNotification,
  DATA_BUNDLES,
  getAnnouncementsServerSnapshot,
  getAnnouncementsSnapshot,
  getNetworkStatusesServerSnapshot,
  getNetworkStatusesSnapshot,
  getNotificationsServerSnapshot,
  getNotificationsSnapshot,
  getRecentOrdersServerSnapshot,
  getRecentOrdersSnapshot,
  getSeenAnnouncementsServerSnapshot,
  getSeenAnnouncementsSnapshot,
  getSeenOrdersServerSnapshot,
  getSeenOrdersSnapshot,
  INITIAL_ORDERS,
  markAllAnnouncementsSeen,
  markAllNotificationsRead,
  markAllOrdersSeen,
  saveRecentOrder,
  subscribeAnnouncements,
  subscribeNetworkStatuses,
  subscribeNotifications,
  subscribeRecentOrders,
  subscribeSeenAnnouncements,
  subscribeSeenOrders,
  type DataBundle,
  type OrderRecord,
} from "@/data/bundles";
import { Navbar } from "./Navbar";
import { HeroSection } from "./HeroSection";
import { BundleGridSection } from "./BundleGridSection";
import { OrderTrackerSection } from "./OrderTrackerSection";
import { CheckoutBottomSheet } from "./CheckoutBottomSheet";
import { NotificationBar } from "./NotificationBar";
import { Footer } from "./Footer";
import { AnnouncementMarquee } from "./AnnouncementMarquee";

export function RoseDataStorefront() {
  const [bundles, setBundles] = useState<DataBundle[]>(DATA_BUNDLES);
  const [selectedBundle, setSelectedBundle] = useState<DataBundle | null>(null);
  const recentOrders = useSyncExternalStore(
    subscribeRecentOrders,
    getRecentOrdersSnapshot,
    getRecentOrdersServerSnapshot
  );
  const networkStatuses = useSyncExternalStore(
    subscribeNetworkStatuses,
    getNetworkStatusesSnapshot,
    getNetworkStatusesServerSnapshot
  );
  const notifications = useSyncExternalStore(
    subscribeNotifications,
    getNotificationsSnapshot,
    getNotificationsServerSnapshot
  );
  const announcements = useSyncExternalStore(
    subscribeAnnouncements,
    getAnnouncementsSnapshot,
    getAnnouncementsServerSnapshot
  );
  const seenAnnouncements = useSyncExternalStore(
    subscribeSeenAnnouncements,
    getSeenAnnouncementsSnapshot,
    getSeenAnnouncementsServerSnapshot
  );
  const seenOrders = useSyncExternalStore(
    subscribeSeenOrders,
    getSeenOrdersSnapshot,
    getSeenOrdersServerSnapshot
  );
  const [activeTrackingCode, setActiveTrackingCode] = useState("RD-1049");
  const [isDark, setIsDark] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotificationBarOpen, setIsNotificationBarOpen] = useState(false);

  useEffect(() => {
    fetch("/api/bundles")
      .then((res) => res.json())
      .then((data: { bundles?: DataBundle[] }) => {
        if (Array.isArray(data.bundles) && data.bundles.length > 0) {
          setBundles(data.bundles);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tracking = params.get("tracking");
    const reference = params.get("reference");

    if (tracking && reference) {
      fetch(
        `/api/checkout/verify?tracking=${encodeURIComponent(tracking)}&reference=${encodeURIComponent(reference)}`
      )
        .then((res) => res.json())
        .then((data: { verified?: boolean; order?: OrderRecord | null }) => {
          if (data.verified && data.order) {
            saveRecentOrder(data.order);
            addOrderNotification(data.order);
            setActiveTrackingCode(data.order.trackingCode);
          }
        })
        .catch(() => {})
        .finally(() => {
          window.history.replaceState({}, "", `${window.location.pathname}#tracker`);
        });
    }
  }, []);

  const isAnyModalOpen =
    selectedBundle !== null ||
    isMenuOpen ||
    isNotificationBarOpen;

  useEffect(() => {
    if (!isAnyModalOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [isAnyModalOpen]);

  const orders = useMemo(() => {
    const merged: Record<string, OrderRecord> = { ...INITIAL_ORDERS };
    for (const order of recentOrders) {
      merged[order.trackingCode] = order;
    }
    return merged;
  }, [recentOrders]);

  const handleToggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  };

  const handleOrderCreated = (order: OrderRecord) => {
    saveRecentOrder(order);
    addOrderNotification(order);
  };

  const handleTrackFromCheckout = (trackingCode: string) => {
    setActiveTrackingCode(trackingCode);
    setSelectedBundle(null);
    setIsNotificationBarOpen(false);
    const trackerEl = document.getElementById("tracker");
    if (trackerEl) {
      trackerEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleOpenNotifications = () => {
    markAllNotificationsRead();
    markAllAnnouncementsSeen(announcements.map((a) => a.id));
    setIsNotificationBarOpen(true);
  };

  const handleOpenOrders = () => {
    markAllOrdersSeen(Object.keys(orders));
  };

  const unreadAlertCount =
    notifications.filter((n) => !n.read).length +
    announcements.filter((a) => !seenAnnouncements.includes(a.id)).length;

  const unseenOrderCount = Object.keys(orders).filter(
    (code) => !seenOrders.includes(code)
  ).length;

  return (
    <div className="flex min-h-svh w-full flex-col overflow-x-clip bg-[var(--bg-blush)] text-[var(--plum-text)] transition-colors duration-200">
      <AnnouncementMarquee />
      <Navbar
        orderCount={unseenOrderCount}
        unreadAlertCount={unreadAlertCount}
        isDark={isDark}
        isMenuOpen={isMenuOpen}
        onToggleTheme={handleToggleTheme}
        onOpenNotifications={handleOpenNotifications}
        onOpenOrders={handleOpenOrders}
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
        onCloseMenu={() => setIsMenuOpen(false)}
      />

      <main className="flex-1">
        <HeroSection />
        <BundleGridSection
          bundles={bundles}
          networkStatuses={networkStatuses}
          onSelectBundle={setSelectedBundle}
        />
        <OrderTrackerSection
          orders={orders}
          recentOrders={recentOrders}
          activeCode={activeTrackingCode}
          onActiveCodeChange={setActiveTrackingCode}
        />
      </main>

      <Footer />

      {selectedBundle && (
        <CheckoutBottomSheet
          key={selectedBundle.id}
          bundle={selectedBundle}
          networkStatus={networkStatuses[selectedBundle.network]}
          onClose={() => setSelectedBundle(null)}
          onOrderCreated={handleOrderCreated}
          onTrackOrder={handleTrackFromCheckout}
        />
      )}

      <NotificationBar
        isOpen={isNotificationBarOpen}
        notifications={notifications}
        announcements={announcements}
        onClose={() => setIsNotificationBarOpen(false)}
        onMarkAllRead={markAllNotificationsRead}
        onSelectOrder={handleTrackFromCheckout}
      />
    </div>
  );
}