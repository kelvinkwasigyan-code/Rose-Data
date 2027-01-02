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
  type AdminAnnouncement,
  type DataBundle,
  type NetworkStatusMap,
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

export interface RoseDataStorefrontProps {
  initialBundles?: DataBundle[];
  initialNetworkStatuses?: NetworkStatusMap;
  initialSettings?: {
    marqueeText?: string;
    marqueeEnabled?: boolean;
    maintenanceMode?: boolean;
    maintenanceMessage?: string;
    paystackFeeMode?: "absorb" | "pass_to_customer";
  };
}

export function RoseDataStorefront({
  initialBundles,
  initialNetworkStatuses,
  initialSettings,
}: RoseDataStorefrontProps = {}) {
  const [bundles, setBundles] = useState<DataBundle[]>(
    initialBundles && initialBundles.length > 0 ? initialBundles : DATA_BUNDLES
  );
  const [selectedBundle, setSelectedBundle] = useState<DataBundle | null>(null);
  const [verifiedOrder, setVerifiedOrder] = useState<OrderRecord | null>(null);
  const recentOrders = useSyncExternalStore(
    subscribeRecentOrders,
    getRecentOrdersSnapshot,
    getRecentOrdersServerSnapshot
  );
  const localNetworkStatuses = useSyncExternalStore(
    subscribeNetworkStatuses,
    getNetworkStatusesSnapshot,
    getNetworkStatusesServerSnapshot
  );
  const [apiNetworkStatuses, setApiNetworkStatuses] =
    useState<NetworkStatusMap | null>(initialNetworkStatuses ?? null);
  const networkStatuses = apiNetworkStatuses ?? localNetworkStatuses;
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
  const [activeTrackingCode, setActiveTrackingCode] = useState("");
  const [apiOrders, setApiOrders] = useState<OrderRecord[]>([]);
  const [apiAnnouncements, setApiAnnouncements] = useState<AdminAnnouncement[]>([]);
  const [isDark, setIsDark] = useState(false);
  const [accentColor, setAccentColor] = useState("#D64572");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotificationBarOpen, setIsNotificationBarOpen] = useState(false);
  const [marqueeText, setMarqueeText] = useState<string | undefined>(
    initialSettings?.marqueeText
  );
  const [marqueeEnabled, setMarqueeEnabled] = useState(
    initialSettings?.marqueeEnabled ?? true
  );
  const [maintenanceMode, setMaintenanceMode] = useState(
    initialSettings?.maintenanceMode ?? false
  );
  const [maintenanceMessage, setMaintenanceMessage] = useState(
    initialSettings?.maintenanceMessage ?? ""
  );
  const [paystackFeeMode, setPaystackFeeMode] = useState<
    "absorb" | "pass_to_customer"
  >(initialSettings?.paystackFeeMode ?? "absorb");

  useEffect(() => {
    const syncStorefrontFeeds = () => {
      fetch("/api/bundles", { cache: "no-store" })
        .then((res) => res.json())
        .then((data: { bundles?: DataBundle[] }) => {
          if (Array.isArray(data.bundles) && data.bundles.length > 0) {
            setBundles(data.bundles);
          }
        })
        .catch(() => {});

      fetch("/api/admin/status")
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { statuses?: NetworkStatusMap } | null) => {
          if (data?.statuses) setApiNetworkStatuses(data.statuses);
        })
        .catch(() => {});

      const deviceCodes = getRecentOrdersSnapshot()
        .filter(
          (o) =>
            o.status !== "placed" &&
            !["RD-1049", "RD-2084", "RD-2103", "RD-2118"].includes(o.trackingCode)
        )
        .map((o) => o.trackingCode)
        .slice(0, 20);

      if (deviceCodes.length > 0) {
        fetch(`/api/orders?codes=${encodeURIComponent(deviceCodes.join(","))}`, {
          cache: "no-store",
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data: { orders?: OrderRecord[] } | null) => {
            if (data?.orders && data.orders.length > 0) {
              setApiOrders(data.orders);
              for (const ord of data.orders) {
                saveRecentOrder(ord);
              }
              setActiveTrackingCode(
                (prev) => prev || data.orders![0].trackingCode
              );
            }
          })
          .catch(() => {});
      }

      fetch("/api/admin/announcements")
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { announcements?: AdminAnnouncement[] } | null) => {
          if (Array.isArray(data?.announcements)) {
            setApiAnnouncements(data.announcements);
          }
        })
        .catch(() => {});

      fetch("/api/admin/storefront")
        .then((res) => (res.ok ? res.json() : null))
        .then(
          (
            data: {
              marqueeText?: string;
              marqueeEnabled?: boolean;
              maintenanceMode?: boolean;
              maintenanceMessage?: string;
              paystackFeeMode?: "absorb" | "pass_to_customer";
            } | null
          ) => {
            if (!data) return;
            if (data.marqueeText !== undefined) setMarqueeText(data.marqueeText);
            if (data.marqueeEnabled !== undefined)
              setMarqueeEnabled(data.marqueeEnabled);
            if (data.maintenanceMode !== undefined)
              setMaintenanceMode(data.maintenanceMode);
            if (data.maintenanceMessage !== undefined)
              setMaintenanceMessage(data.maintenanceMessage);
            if (data.paystackFeeMode !== undefined)
              setPaystackFeeMode(data.paystackFeeMode);
          }
        )
        .catch(() => {});
    };

    syncStorefrontFeeds();
    const timer = window.setInterval(syncStorefrontFeeds, 20000);
    window.addEventListener("focus", syncStorefrontFeeds);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", syncStorefrontFeeds);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tracking = params.get("tracking");
    const reference = params.get("reference") || params.get("trxref");

    if (reference) {
      const qs = new URLSearchParams({ reference });
      if (tracking) qs.set("tracking", tracking);

      fetch(`/api/checkout/verify?${qs.toString()}`)
        .then((res) => res.json())
        .then((data: { verified?: boolean; order?: OrderRecord | null }) => {
          if (data.verified && data.order) {
            const confirmed = data.order;
            saveRecentOrder(confirmed);
            addOrderNotification(confirmed);
            setApiOrders((prev) => [
              confirmed,
              ...prev.filter((o) => o.trackingCode !== confirmed.trackingCode),
            ]);
            setActiveTrackingCode(confirmed.trackingCode);
            setVerifiedOrder(confirmed);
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
    verifiedOrder !== null ||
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

  const realRecentOrders = useMemo(() => {
    const byCode = new Map<string, OrderRecord>();
    for (const order of recentOrders) {
      if (
        order.status !== "placed" &&
        !["RD-1049", "RD-2084", "RD-2103", "RD-2118"].includes(order.trackingCode)
      ) {
        byCode.set(order.trackingCode, order);
      }
    }
    for (const order of apiOrders) {
      if (byCode.has(order.trackingCode)) {
        byCode.set(order.trackingCode, order);
      }
    }
    return Array.from(byCode.values()).slice(0, 6);
  }, [apiOrders, recentOrders]);

  const orders = useMemo(() => {
    const merged: Record<string, OrderRecord> = {};
    for (const order of realRecentOrders) {
      merged[order.trackingCode] = order;
    }
    return merged;
  }, [realRecentOrders]);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const savedTheme = localStorage.getItem("rose_storefront_theme");
        if (savedTheme === "dark") {
          setIsDark(true);
          document.documentElement.classList.add("dark");
        }
        const savedAccent = localStorage.getItem("rose_storefront_accent");
        if (savedAccent && /^#[0-9A-Fa-f]{6}$/.test(savedAccent)) {
          setAccentColor(savedAccent);
          document.documentElement.style.setProperty(
            "--storefront-accent",
            savedAccent
          );
        }
      } catch {
        // Ignore storage errors
      }
    });
  }, []);

  const handleSetThemeMode = (dark: boolean) => {
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("rose_storefront_theme", dark ? "dark" : "light");
    } catch {
      // Ignore storage errors
    }
  };

  const handleSelectAccentColor = (hex: string) => {
    setAccentColor(hex);
    document.documentElement.style.setProperty("--storefront-accent", hex);
    try {
      localStorage.setItem("rose_storefront_accent", hex);
    } catch {
      // Ignore storage errors
    }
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

  const mergedAnnouncements = useMemo(() => {
    const byId = new Map<string, AdminAnnouncement>();
    for (const a of apiAnnouncements) {
      byId.set(a.id, a);
    }
    for (const a of announcements) {
      if (!byId.has(a.id)) byId.set(a.id, a);
    }
    return Array.from(byId.values());
  }, [apiAnnouncements, announcements]);

  const handleOpenNotifications = () => {
    markAllNotificationsRead();
    markAllAnnouncementsSeen(mergedAnnouncements.map((a) => a.id));
    setIsNotificationBarOpen(true);
  };

  const handleOpenOrders = () => {
    markAllOrdersSeen(Object.keys(orders));
  };

  const unreadAlertCount =
    notifications.filter((n) => !n.read).length +
    mergedAnnouncements.filter((a) => !seenAnnouncements.includes(a.id)).length;

  const unseenOrderCount = Object.keys(orders).filter(
    (code) => !seenOrders.includes(code)
  ).length;

  return (
    <div className="flex min-h-svh w-full flex-col overflow-x-clip bg-[var(--bg-blush)] text-[var(--plum-text)] transition-colors duration-200">
      <AnnouncementMarquee text={marqueeText} enabled={marqueeEnabled} />
      <Navbar
        orderCount={unseenOrderCount}
        unreadAlertCount={unreadAlertCount}
        isDark={isDark}
        accentColor={accentColor}
        isMenuOpen={isMenuOpen}
        onSetThemeMode={handleSetThemeMode}
        onSelectAccentColor={handleSelectAccentColor}
        onOpenNotifications={handleOpenNotifications}
        onOpenOrders={handleOpenOrders}
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
        onCloseMenu={() => setIsMenuOpen(false)}
      />

      <main className="flex-1">
        <HeroSection bundles={bundles} />
        {maintenanceMode ? (
          <section
            id="bundles"
            className="relative z-10 w-full border-y border-[var(--border-soft)] bg-white py-14 text-center"
          >
            <div className="mx-auto max-w-xl px-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#D64572]">
                Scheduled Maintenance
              </p>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-[#2E1A22] sm:text-3xl">
                Checkouts temporarily paused
              </h2>
              <p className="mt-2 text-sm font-medium text-[#7A5965]">
                {maintenanceMessage ||
                  "We are performing brief scheduled maintenance. Order tracking remains online below."}
              </p>
            </div>
          </section>
        ) : (
          <BundleGridSection
            bundles={bundles}
            networkStatuses={networkStatuses}
            onSelectBundle={setSelectedBundle}
          />
        )}
        <OrderTrackerSection
          orders={orders}
          recentOrders={realRecentOrders}
          activeCode={activeTrackingCode}
          onActiveCodeChange={setActiveTrackingCode}
        />
      </main>

      <Footer />

      {(selectedBundle || verifiedOrder) && (
        <CheckoutBottomSheet
          key={selectedBundle?.id ?? verifiedOrder?.trackingCode}
          bundle={selectedBundle}
          initialConfirmedOrder={verifiedOrder}
          networkStatus={
            networkStatuses[
              selectedBundle?.network ?? verifiedOrder?.network ?? "MTN"
            ]
          }
          paystackFeeMode={paystackFeeMode}
          onClose={() => {
            setSelectedBundle(null);
            setVerifiedOrder(null);
          }}
          onOrderCreated={handleOrderCreated}
          onTrackOrder={(code) => {
            setVerifiedOrder(null);
            handleTrackFromCheckout(code);
          }}
        />
      )}

      <NotificationBar
        isOpen={isNotificationBarOpen}
        notifications={notifications}
        announcements={mergedAnnouncements}
        onClose={() => setIsNotificationBarOpen(false)}
        onMarkAllRead={markAllNotificationsRead}
        onSelectOrder={handleTrackFromCheckout}
      />
    </div>
  );
}