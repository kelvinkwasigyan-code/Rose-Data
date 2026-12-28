export type NetworkId = "MTN" | "Telecel" | "AT";

export type NetworkSpeedStatus = "Fast" | "Normal" | "Delayed" | "Paused";
export type NetworkStatusMap = Record<NetworkId, NetworkSpeedStatus>;

export const DEFAULT_NETWORK_STATUSES: NetworkStatusMap = {
  MTN: "Fast",
  Telecel: "Normal",
  AT: "Delayed",
};

export const NETWORK_STATUS_META: Record<
  NetworkSpeedStatus,
  {
    label: string;
    eta: string;
    dotClass: string;
    pillClass: string;
  }
> = {
  Fast: {
    label: "Fast",
    eta: "~1 min",
    dotClass: "bg-[#10B981]",
    pillClass:
      "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] dark:border-[#1E4D3B] dark:bg-[#0F2E23] dark:text-[#6EE7B7]",
  },
  Normal: {
    label: "Normal",
    eta: "~3–5m",
    dotClass: "bg-[#F59E0B]",
    pillClass:
      "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] dark:border-[#5C441B] dark:bg-[#2E2311] dark:text-[#FCD34D]",
  },
  Delayed: {
    label: "Delayed",
    eta: "~10–20m",
    dotClass: "bg-[#E04875]",
    pillClass:
      "border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239] dark:border-[#5E2434] dark:bg-[#33131D] dark:text-[#FDA4AF]",
  },
  Paused: {
    label: "Paused",
    eta: "Unavailable",
    dotClass: "bg-[#9CA3AF]",
    pillClass:
      "border-[#E5E7EB] bg-[#F9FAFB] text-[#4B5563] dark:border-[#374151] dark:bg-[#1F2937] dark:text-[#D1D5DB]",
  },
};

export const NETWORK_PREFIXES: Record<NetworkId, readonly string[]> = {
  MTN: ["024", "025", "054", "055", "059", "053"],
  Telecel: ["020", "050"],
  AT: ["026", "027", "056", "057"],
};

export function detectGhanaNetwork(phone: string): NetworkId | null {
  if (phone.length < 3) return null;
  const prefix = phone.slice(0, 3);
  for (const [network, prefixes] of Object.entries(NETWORK_PREFIXES) as [
    NetworkId,
    readonly string[],
  ][]) {
    if (prefixes.includes(prefix)) return network;
  }
  return null;
}

export interface DataBundle {
  id: string;
  network: NetworkId;
  volume: string;
  priceGhs: number;
  validity: string;
  tagline: string;
  popular?: boolean;
}

export type OrderStep = "placed" | "confirmed" | "dispatched" | "delivered";

export interface OrderRecord {
  trackingCode: string;
  network: NetworkId;
  bundleVolume: string;
  priceGhs: number;
  phoneNumber: string;
  paymentMethod: "MoMo" | "Paystack" | "Wallet";
  status: OrderStep;
  createdAt: string;
  estimatedDelivery: string;
  recipientName?: string;
  giftNote?: string;
}

export interface OrderNotification {
  id: string;
  trackingCode: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface AdminAnnouncement {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  priority: "info" | "important";
}

export const NETWORK_META: Record<
  NetworkId,
  {
    label: string;
    fullName: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    accentDot: string;
    cardSurface: string;
    cardBorder: string;
    ctaButton: string;
  }
> = {
  MTN: {
    label: "MTN",
    fullName: "MTN Ghana",
    badgeBg: "bg-[#FEF3C7] dark:bg-[#3A2B12]",
    badgeText: "text-[#92400E] dark:text-[#FCD34D]",
    badgeBorder: "border-[#FCD34D] dark:border-[#78350F]",
    accentDot: "bg-[#F59E0B]",
    cardSurface:
      "bg-gradient-to-b from-[#FFFDF0] via-[#FEF3C7] to-[#FDE68A] dark:from-[#332710] dark:via-[#2A200D] dark:to-[#21180A]",
    cardBorder: "border-[#FCD34D] dark:border-[#78350F]",
    ctaButton:
      "bg-[#FACC15] hover:bg-[#EAB308] text-[#2E1A22] shadow-[0_6px_18px_-4px_rgba(202,138,4,0.35)]",
  },
  Telecel: {
    label: "Telecel",
    fullName: "Telecel Ghana",
    badgeBg: "bg-[#DC2626] dark:bg-[#B91C1C]",
    badgeText: "text-white",
    badgeBorder: "border-[#B91C1C] dark:border-[#991B1B]",
    accentDot: "bg-white",
    cardSurface:
      "bg-gradient-to-b from-[#FFF1F1] via-[#FFE0E0] to-[#FEC8C8] dark:from-[#451215] dark:via-[#360E10] dark:to-[#28090B]",
    cardBorder: "border-[#F87171] dark:border-[#991B1B]",
    ctaButton:
      "bg-[#DC2626] hover:bg-[#B91C1C] text-white shadow-[0_6px_18px_-4px_rgba(185,28,28,0.35)]",
  },
  AT: {
    label: "AT",
    fullName: "AT Ghana",
    badgeBg: "bg-[#2563EB] dark:bg-[#1D4ED8]",
    badgeText: "text-white",
    badgeBorder: "border-[#1D4ED8] dark:border-[#1E40AF]",
    accentDot: "bg-white",
    cardSurface:
      "bg-gradient-to-b from-[#EFF6FF] via-[#DBEAFE] to-[#BFDBFE] dark:from-[#132145] dark:via-[#172855] dark:to-[#0F1B3A]",
    cardBorder: "border-[#60A5FA] dark:border-[#1D4ED8]",
    ctaButton:
      "bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-[0_6px_18px_-4px_rgba(29,78,216,0.35)]",
  },
};

export const DATA_BUNDLES: DataBundle[] = [
  {
    id: "mtn-1gb",
    network: "MTN",
    volume: "1 GB",
    priceGhs: 6.0,
    validity: "Non-Expiry",
    tagline: "Light browsing, WhatsApp & daily essentials",
  },
  {
    id: "mtn-3gb",
    network: "MTN",
    volume: "3 GB",
    priceGhs: 16.5,
    validity: "Non-Expiry",
    tagline: "Smooth social feeds, music & video calls",
  },
  {
    id: "mtn-5gb",
    network: "MTN",
    volume: "5 GB",
    priceGhs: 25.0,
    validity: "Non-Expiry",
    tagline: "Our best-selling everyday MTN data pack",
    popular: true,
  },
  {
    id: "mtn-10gb",
    network: "MTN",
    volume: "10 GB",
    priceGhs: 46.0,
    validity: "Non-Expiry",
    tagline: "Heavy streaming, remote work & cloud sync",
  },
  {
    id: "telecel-2gb",
    network: "Telecel",
    volume: "2 GB",
    priceGhs: 11.0,
    validity: "30 Days",
    tagline: "Reliable everyday browsing on Telecel",
  },
  {
    id: "telecel-5gb",
    network: "Telecel",
    volume: "5 GB",
    priceGhs: 24.0,
    validity: "30 Days",
    tagline: "High-speed reels, FaceTime & downloads",
    popular: true,
  },
  {
    id: "telecel-12gb",
    network: "Telecel",
    volume: "12 GB",
    priceGhs: 52.0,
    validity: "30 Days",
    tagline: "Extended monthly data for creators & study",
  },
  {
    id: "at-2gb",
    network: "AT",
    volume: "2 GB",
    priceGhs: 9.5,
    validity: "Non-Expiry",
    tagline: "Crisp value pack with zero expiry pressure",
  },
  {
    id: "at-5gb",
    network: "AT",
    volume: "5 GB",
    priceGhs: 21.0,
    validity: "Non-Expiry",
    tagline: "Effortless streaming & weekend bingeing",
    popular: true,
  },
  {
    id: "at-15gb",
    network: "AT",
    volume: "15 GB",
    priceGhs: 56.0,
    validity: "Non-Expiry",
    tagline: "Generous high-capacity bundle for power users",
  },
];

export const INITIAL_ORDERS: Record<string, OrderRecord> = {
  "RD-1049": {
    trackingCode: "RD-1049",
    network: "MTN",
    bundleVolume: "5 GB",
    priceGhs: 25.0,
    phoneNumber: "0248192045",
    paymentMethod: "MoMo",
    status: "delivered",
    createdAt: "Today, 14:22 GMT",
    estimatedDelivery: "Delivered in 48 seconds",
  },
  "RD-2084": {
    trackingCode: "RD-2084",
    network: "Telecel",
    bundleVolume: "12 GB",
    priceGhs: 52.0,
    phoneNumber: "0503948120",
    paymentMethod: "Paystack",
    status: "dispatched",
    createdAt: "Today, 19:05 GMT",
    estimatedDelivery: "Arriving in ~1 minute",
  },
};

const RECENT_ORDERS_STORAGE_KEY = "rose-data-recent-orders";
const RECENT_ORDERS_EVENT = "rose-data-orders-updated";
const EMPTY_RECENT_ORDERS: OrderRecord[] = [];
let cachedRawOrders: string | null = null;
let cachedParsedOrders: OrderRecord[] = EMPTY_RECENT_ORDERS;

export function getRecentOrdersServerSnapshot(): OrderRecord[] {
  return EMPTY_RECENT_ORDERS;
}

export function getRecentOrdersSnapshot(): OrderRecord[] {
  if (typeof window === "undefined") return EMPTY_RECENT_ORDERS;
  try {
    const raw = window.localStorage.getItem(RECENT_ORDERS_STORAGE_KEY);
    if (!raw) {
      cachedRawOrders = null;
      cachedParsedOrders = EMPTY_RECENT_ORDERS;
      return EMPTY_RECENT_ORDERS;
    }
    if (raw === cachedRawOrders) {
      return cachedParsedOrders;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return EMPTY_RECENT_ORDERS;
    cachedRawOrders = raw;
    cachedParsedOrders = parsed as OrderRecord[];
    return cachedParsedOrders;
  } catch {
    return EMPTY_RECENT_ORDERS;
  }
}

export function subscribeRecentOrders(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(RECENT_ORDERS_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(RECENT_ORDERS_EVENT, handler);
  };
}

export function saveRecentOrder(order: OrderRecord): void {
  if (typeof window === "undefined") return;
  try {
    const current = getRecentOrdersSnapshot();
    const deduped = current.filter(
      (item) => item.trackingCode !== order.trackingCode
    );
    const next = [order, ...deduped].slice(0, 8);
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(RECENT_ORDERS_STORAGE_KEY, serialized);
    cachedRawOrders = serialized;
    cachedParsedOrders = next;
    window.dispatchEvent(new Event(RECENT_ORDERS_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

const NETWORK_STATUS_STORAGE_KEY = "rose-data-network-statuses";
const NETWORK_STATUS_EVENT = "rose-data-network-statuses-updated";
let cachedRawStatuses: string | null = null;
let cachedParsedStatuses: NetworkStatusMap = DEFAULT_NETWORK_STATUSES;

export function getNetworkStatusesServerSnapshot(): NetworkStatusMap {
  return DEFAULT_NETWORK_STATUSES;
}

export function getNetworkStatusesSnapshot(): NetworkStatusMap {
  if (typeof window === "undefined") return DEFAULT_NETWORK_STATUSES;
  try {
    const raw = window.localStorage.getItem(NETWORK_STATUS_STORAGE_KEY);
    if (!raw) {
      cachedRawStatuses = null;
      cachedParsedStatuses = DEFAULT_NETWORK_STATUSES;
      return DEFAULT_NETWORK_STATUSES;
    }
    if (raw === cachedRawStatuses) {
      return cachedParsedStatuses;
    }
    const parsed = JSON.parse(raw) as Partial<NetworkStatusMap>;
    cachedRawStatuses = raw;
    cachedParsedStatuses = {
      MTN: parsed.MTN ?? DEFAULT_NETWORK_STATUSES.MTN,
      Telecel: parsed.Telecel ?? DEFAULT_NETWORK_STATUSES.Telecel,
      AT: parsed.AT ?? DEFAULT_NETWORK_STATUSES.AT,
    };
    return cachedParsedStatuses;
  } catch {
    return DEFAULT_NETWORK_STATUSES;
  }
}

export function subscribeNetworkStatuses(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(NETWORK_STATUS_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(NETWORK_STATUS_EVENT, handler);
  };
}

export function saveNetworkStatuses(next: NetworkStatusMap): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(NETWORK_STATUS_STORAGE_KEY, serialized);
    cachedRawStatuses = serialized;
    cachedParsedStatuses = next;
    window.dispatchEvent(new Event(NETWORK_STATUS_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export const INITIAL_NOTIFICATIONS: OrderNotification[] = [
  {
    id: "notif-1049",
    trackingCode: "RD-1049",
    title: "Order RD-1049 Delivered",
    message: "MTN 5 GB bundle has been credited to 0248192045.",
    createdAt: "Today, 14:22 GMT",
    read: false,
  },
  {
    id: "notif-2084",
    trackingCode: "RD-2084",
    title: "Order RD-2084 Dispatched",
    message: "Telecel 12 GB bundle sent to gateway for 0503948120.",
    createdAt: "Today, 19:05 GMT",
    read: false,
  },
];

const NOTIFICATIONS_STORAGE_KEY = "rose-data-notifications";
const NOTIFICATIONS_EVENT = "rose-data-notifications-updated";
let cachedRawNotifications: string | null = null;
let cachedParsedNotifications: OrderNotification[] = INITIAL_NOTIFICATIONS;

export function getNotificationsServerSnapshot(): OrderNotification[] {
  return INITIAL_NOTIFICATIONS;
}

export function getNotificationsSnapshot(): OrderNotification[] {
  if (typeof window === "undefined") return INITIAL_NOTIFICATIONS;
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!raw) {
      cachedRawNotifications = null;
      cachedParsedNotifications = INITIAL_NOTIFICATIONS;
      return INITIAL_NOTIFICATIONS;
    }
    if (raw === cachedRawNotifications) {
      return cachedParsedNotifications;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return INITIAL_NOTIFICATIONS;
    cachedRawNotifications = raw;
    cachedParsedNotifications = parsed as OrderNotification[];
    return cachedParsedNotifications;
  } catch {
    return INITIAL_NOTIFICATIONS;
  }
}

export function subscribeNotifications(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(NOTIFICATIONS_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(NOTIFICATIONS_EVENT, handler);
  };
}

export function addOrderNotification(order: OrderRecord): void {
  if (typeof window === "undefined") return;
  try {
    const current = getNotificationsSnapshot();
    const newNotif: OrderNotification = {
      id: `notif-${order.trackingCode}-${Date.now()}`,
      trackingCode: order.trackingCode,
      title: `Order ${order.trackingCode} Confirmed`,
      message: `${order.network} ${order.bundleVolume} for ${
        order.recipientName
          ? `${order.recipientName} (${order.phoneNumber})`
          : order.phoneNumber
      }.`,
      createdAt: "Just now",
      read: false,
    };
    const next = [newNotif, ...current].slice(0, 15);
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, serialized);
    cachedRawNotifications = serialized;
    cachedParsedNotifications = next;
    window.dispatchEvent(new Event(NOTIFICATIONS_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function markAllNotificationsRead(): void {
  if (typeof window === "undefined") return;
  try {
    const current = getNotificationsSnapshot();
    const next = current.map((n) => ({ ...n, read: true }));
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, serialized);
    cachedRawNotifications = serialized;
    cachedParsedNotifications = next;
    window.dispatchEvent(new Event(NOTIFICATIONS_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export const INITIAL_ANNOUNCEMENTS: AdminAnnouncement[] = [
  {
    id: "ann-welcome",
    title: "Instant MoMo & Paystack Checkout Live",
    message:
      "MTN and Telecel bundles are dispatching in under 60 seconds. Check live network status before ordering.",
    createdAt: "Admin • Today",
    priority: "info",
  },
];

const ANNOUNCEMENTS_STORAGE_KEY = "rose-data-announcements";
const ANNOUNCEMENTS_EVENT = "rose-data-announcements-updated";
let cachedRawAnnouncements: string | null = null;
let cachedParsedAnnouncements: AdminAnnouncement[] = INITIAL_ANNOUNCEMENTS;

export function getAnnouncementsServerSnapshot(): AdminAnnouncement[] {
  return INITIAL_ANNOUNCEMENTS;
}

export function getAnnouncementsSnapshot(): AdminAnnouncement[] {
  if (typeof window === "undefined") return INITIAL_ANNOUNCEMENTS;
  try {
    const raw = window.localStorage.getItem(ANNOUNCEMENTS_STORAGE_KEY);
    if (!raw) {
      cachedRawAnnouncements = null;
      cachedParsedAnnouncements = INITIAL_ANNOUNCEMENTS;
      return INITIAL_ANNOUNCEMENTS;
    }
    if (raw === cachedRawAnnouncements) {
      return cachedParsedAnnouncements;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return INITIAL_ANNOUNCEMENTS;
    cachedRawAnnouncements = raw;
    cachedParsedAnnouncements = parsed as AdminAnnouncement[];
    return cachedParsedAnnouncements;
  } catch {
    return INITIAL_ANNOUNCEMENTS;
  }
}

export function subscribeAnnouncements(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(ANNOUNCEMENTS_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(ANNOUNCEMENTS_EVENT, handler);
  };
}

export function publishAnnouncement(
  title: string,
  message: string,
  priority: "info" | "important" = "info"
): void {
  if (typeof window === "undefined") return;
  try {
    const current = getAnnouncementsSnapshot();
    const newItem: AdminAnnouncement = {
      id: `ann-${Date.now()}`,
      title: title.trim(),
      message: message.trim(),
      createdAt: "Admin • Just now",
      priority,
    };
    const next = [newItem, ...current].slice(0, 12);
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(ANNOUNCEMENTS_STORAGE_KEY, serialized);
    cachedRawAnnouncements = serialized;
    cachedParsedAnnouncements = next;
    window.dispatchEvent(new Event(ANNOUNCEMENTS_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function deleteAnnouncement(id: string): void {
  if (typeof window === "undefined") return;
  try {
    const current = getAnnouncementsSnapshot();
    const next = current.filter((item) => item.id !== id);
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(ANNOUNCEMENTS_STORAGE_KEY, serialized);
    cachedRawAnnouncements = serialized;
    cachedParsedAnnouncements = next;
    window.dispatchEvent(new Event(ANNOUNCEMENTS_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

const SEEN_ANNOUNCEMENTS_KEY = "rose-data-seen-announcements";
const SEEN_ANNOUNCEMENTS_EVENT = "rose-data-seen-announcements-updated";
const EMPTY_STRING_ARRAY: string[] = [];
let cachedRawSeenAnnouncements: string | null = null;
let cachedParsedSeenAnnouncements: string[] = EMPTY_STRING_ARRAY;

export function getSeenAnnouncementsServerSnapshot(): string[] {
  return EMPTY_STRING_ARRAY;
}

export function getSeenAnnouncementsSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_STRING_ARRAY;
  try {
    const raw = window.localStorage.getItem(SEEN_ANNOUNCEMENTS_KEY);
    if (!raw) {
      cachedRawSeenAnnouncements = null;
      cachedParsedSeenAnnouncements = EMPTY_STRING_ARRAY;
      return EMPTY_STRING_ARRAY;
    }
    if (raw === cachedRawSeenAnnouncements) return cachedParsedSeenAnnouncements;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return EMPTY_STRING_ARRAY;
    cachedRawSeenAnnouncements = raw;
    cachedParsedSeenAnnouncements = parsed as string[];
    return cachedParsedSeenAnnouncements;
  } catch {
    return EMPTY_STRING_ARRAY;
  }
}

export function subscribeSeenAnnouncements(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(SEEN_ANNOUNCEMENTS_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(SEEN_ANNOUNCEMENTS_EVENT, handler);
  };
}

export function markAllAnnouncementsSeen(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    const current = getSeenAnnouncementsSnapshot();
    const merged = Array.from(new Set([...current, ...ids]));
    const serialized = JSON.stringify(merged);
    window.localStorage.setItem(SEEN_ANNOUNCEMENTS_KEY, serialized);
    cachedRawSeenAnnouncements = serialized;
    cachedParsedSeenAnnouncements = merged;
    window.dispatchEvent(new Event(SEEN_ANNOUNCEMENTS_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

const SEEN_ORDERS_KEY = "rose-data-seen-orders";
const SEEN_ORDERS_EVENT = "rose-data-seen-orders-updated";
let cachedRawSeenOrders: string | null = null;
let cachedParsedSeenOrders: string[] = EMPTY_STRING_ARRAY;

export function getSeenOrdersServerSnapshot(): string[] {
  return EMPTY_STRING_ARRAY;
}

export function getSeenOrdersSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_STRING_ARRAY;
  try {
    const raw = window.localStorage.getItem(SEEN_ORDERS_KEY);
    if (!raw) {
      cachedRawSeenOrders = null;
      cachedParsedSeenOrders = EMPTY_STRING_ARRAY;
      return EMPTY_STRING_ARRAY;
    }
    if (raw === cachedRawSeenOrders) return cachedParsedSeenOrders;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return EMPTY_STRING_ARRAY;
    cachedRawSeenOrders = raw;
    cachedParsedSeenOrders = parsed as string[];
    return cachedParsedSeenOrders;
  } catch {
    return EMPTY_STRING_ARRAY;
  }
}

export function subscribeSeenOrders(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(SEEN_ORDERS_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(SEEN_ORDERS_EVENT, handler);
  };
}

export function markAllOrdersSeen(codes: string[]): void {
  if (typeof window === "undefined") return;
  try {
    const current = getSeenOrdersSnapshot();
    const merged = Array.from(new Set([...current, ...codes]));
    const serialized = JSON.stringify(merged);
    window.localStorage.setItem(SEEN_ORDERS_KEY, serialized);
    cachedRawSeenOrders = serialized;
    cachedParsedSeenOrders = merged;
    window.dispatchEvent(new Event(SEEN_ORDERS_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}