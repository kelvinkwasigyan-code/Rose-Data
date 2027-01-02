import type { NetworkId, NetworkStatusMap } from "@/data/bundles";

export type SupplierId = "Bundle Server";
export type AdminTimeframe = "all" | "today" | "7d" | "30d";

export const ADMIN_NUMBER = "0537929263";

export function isAdminNumberManualOrder(order: {
  phoneNumber: string;
  paystackReference?: string;
  adminNote?: string;
}): boolean {
  const digits = order.phoneNumber.replace(/\D/g, "");
  const normalized =
    digits.length === 12 && digits.startsWith("233")
      ? `0${digits.slice(3)}`
      : digits;
  if (normalized !== ADMIN_NUMBER) return false;
  return Boolean(
    order.paystackReference?.startsWith("MANUAL-") ||
      order.adminNote?.toLowerCase().includes("admin number")
  );
}

export type AdminOrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "delivered"
  | "failed"
  | "refunded";

export interface AdminOrder {
  trackingCode: string;
  network: NetworkId;
  bundleId: string;
  bundleVolume: string;
  wholesaleCostGhs: number;
  priceGhs: number;
  phoneNumber: string;
  recipientName?: string;
  giftNote?: string;
  paymentMethod: "MoMo" | "Paystack" | "Wallet";
  paystackReference: string;
  providerReference?: string;
  supplier: SupplierId;
  status: AdminOrderStatus;
  adminNote?: string;
  createdAt: string;
}

export interface AdminBundle {
  id: string;
  network: NetworkId;
  volume: string;
  wholesaleCostGhs: number;
  priceGhs: number;
  validity: string;
  tagline: string;
  inStock: boolean;
  popular?: boolean;
}

export interface PromoCode {
  id: string;
  code: string;
  discountType: "percent" | "flat";
  discountValue: number;
  active: boolean;
  expiresAt: string;
  usageLimit: number | null;
  usedCount: number;
}

export interface BundleServerWalletSummary {
  configured: boolean;
  businessName: string;
  balanceGhs: number;
  earnedProfitGhs: number;
  status: "Normal" | "Warning" | "Critical";
  note: string;
}

export interface StorefrontSettings {
  marqueeText: string;
  marqueeEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  paystackFeeMode: "absorb" | "pass_to_customer";
  telegramChatId: string;
  alertEmail: string;
  alertNewPaid: boolean;
  alertFailed: boolean;
  alertSecurity: boolean;
  alertLowStock: boolean;
  dispatchLocked: boolean;
  dispatchLockReason: string;
  adminPasswordHash?: string;
  adminPinHash?: string;
}

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  action: string;
  target: string;
  details: string;
  createdAt: string;
}

export interface WebhookLogEntry {
  id: string;
  source: "paystack" | "bundle-server";
  event: string;
  reference: string;
  trackingCode?: string;
  status: string;
  outcome: string;
  payloadSummary?: string;
  createdAt: string;
}

export interface AdminSessionRecord {
  id: string;
  actorEmail: string;
  ipAddress: string;
  userAgent: string;
  revoked: boolean;
  expiresAt: string;
  createdAt: string;
  current?: boolean;
}

export function getWalletHealthStatus(
  balanceGhs: number
): "Normal" | "Warning" | "Critical" {
  if (balanceGhs <= 50) return "Critical";
  if (balanceGhs <= 150) return "Warning";
  return "Normal";
}

// Clean typed mock fallback store used when Supabase tables are not yet seeded
export const MOCK_ADMIN_BUNDLES: AdminBundle[] = [
  {
    id: "mtn-1gb",
    network: "MTN",
    volume: "1 GB",
    wholesaleCostGhs: 4.5,
    priceGhs: 6.0,
    validity: "90 Days",
    tagline: "Light browsing, WhatsApp & daily essentials",
    inStock: true,
  },
  {
    id: "mtn-3gb",
    network: "MTN",
    volume: "3 GB",
    wholesaleCostGhs: 13.0,
    priceGhs: 16.5,
    validity: "90 Days",
    tagline: "Smooth social feeds, music & video calls",
    inStock: true,
  },
  {
    id: "mtn-5gb",
    network: "MTN",
    volume: "5 GB",
    wholesaleCostGhs: 20.5,
    priceGhs: 25.0,
    validity: "90 Days",
    tagline: "Our best-selling everyday MTN data pack",
    inStock: true,
    popular: true,
  },
  {
    id: "mtn-10gb",
    network: "MTN",
    volume: "10 GB",
    wholesaleCostGhs: 39.0,
    priceGhs: 46.0,
    validity: "90 Days",
    tagline: "Heavy streaming, remote work & cloud sync",
    inStock: true,
  },
  {
    id: "telecel-2gb",
    network: "Telecel",
    volume: "2 GB",
    wholesaleCostGhs: 8.5,
    priceGhs: 11.0,
    validity: "30 Days",
    tagline: "Reliable everyday browsing on Telecel",
    inStock: true,
  },
  {
    id: "telecel-5gb",
    network: "Telecel",
    volume: "5 GB",
    wholesaleCostGhs: 19.5,
    priceGhs: 24.0,
    validity: "30 Days",
    tagline: "High-speed reels, FaceTime & downloads",
    inStock: true,
    popular: true,
  },
  {
    id: "telecel-12gb",
    network: "Telecel",
    volume: "12 GB",
    wholesaleCostGhs: 43.0,
    priceGhs: 52.0,
    validity: "30 Days",
    tagline: "Extended monthly data for creators & study",
    inStock: true,
  },
  {
    id: "at-2gb",
    network: "AT",
    volume: "2 GB",
    wholesaleCostGhs: 7.5,
    priceGhs: 9.5,
    validity: "90 Days",
    tagline: "Crisp value pack with zero expiry pressure",
    inStock: true,
  },
  {
    id: "at-5gb",
    network: "AT",
    volume: "5 GB",
    wholesaleCostGhs: 17.0,
    priceGhs: 21.0,
    validity: "90 Days",
    tagline: "Effortless streaming & weekend bingeing",
    inStock: true,
    popular: true,
  },
  {
    id: "at-15gb",
    network: "AT",
    volume: "15 GB",
    wholesaleCostGhs: 46.5,
    priceGhs: 56.0,
    validity: "90 Days",
    tagline: "Generous high-capacity bundle for power users",
    inStock: false,
  },
];

export const MOCK_ADMIN_ORDERS: AdminOrder[] = [
  {
    trackingCode: "RD-1049",
    network: "MTN",
    bundleId: "mtn-5gb",
    bundleVolume: "5 GB",
    wholesaleCostGhs: 20.5,
    priceGhs: 25.0,
    phoneNumber: "0248192045",
    recipientName: "Ama Serwaa",
    paymentMethod: "MoMo",
    paystackReference: "RD-1049-PS8812",
    providerReference: "bs-1049-API",
    supplier: "Bundle Server",
    status: "delivered",
    createdAt: new Date().toISOString(),
  },
  {
    trackingCode: "RD-2084",
    network: "Telecel",
    bundleId: "telecel-12gb",
    bundleVolume: "12 GB",
    wholesaleCostGhs: 43.0,
    priceGhs: 52.0,
    phoneNumber: "0503948120",
    paymentMethod: "Paystack",
    paystackReference: "RD-2084-PS9041",
    providerReference: "bs-2084-API",
    supplier: "Bundle Server",
    status: "processing",
    createdAt: new Date().toISOString(),
  },
  {
    trackingCode: "RD-2103",
    network: "AT",
    bundleId: "at-5gb",
    bundleVolume: "5 GB",
    wholesaleCostGhs: 17.0,
    priceGhs: 21.0,
    phoneNumber: "0274419082",
    paymentMethod: "MoMo",
    paystackReference: "RD-2103-PS9120",
    supplier: "Bundle Server",
    status: "failed",
    adminNote: "AT gateway timeout — ready for Bundle Server retry",
    createdAt: new Date().toISOString(),
  },
  {
    trackingCode: "RD-2118",
    network: "MTN",
    bundleId: "mtn-10gb",
    bundleVolume: "10 GB",
    wholesaleCostGhs: 39.0,
    priceGhs: 46.0,
    phoneNumber: "0549081123",
    paymentMethod: "Paystack",
    paystackReference: "RD-2118-PS9204",
    supplier: "Bundle Server",
    status: "paid",
    createdAt: new Date().toISOString(),
  },
];

export const MOCK_PROMO_CODES: PromoCode[] = [
  {
    id: "promo-rose10",
    code: "ROSE10",
    discountType: "percent",
    discountValue: 10,
    active: true,
    expiresAt: "2027-03-31",
    usageLimit: 200,
    usedCount: 34,
  },
  {
    id: "promo-sweet2",
    code: "SWEET2",
    discountType: "flat",
    discountValue: 2,
    active: true,
    expiresAt: "2027-01-31",
    usageLimit: 100,
    usedCount: 19,
  },
];

export const DEFAULT_STORE_SETTINGS: StorefrontSettings = {
  marqueeText:
    "Instant delivery on most orders • MTN, Telecel & AT 90-day bundles • Pay easily with Paystack • Live RD tracking with every purchase • Automated top-ups 24/7",
  marqueeEnabled: true,
  maintenanceMode: false,
  maintenanceMessage:
    "We are performing brief scheduled maintenance. Order tracking remains online.",
  paystackFeeMode: "absorb",
  telegramChatId: "",
  alertEmail: "roseakyaao@gmail.com",
  alertNewPaid: true,
  alertFailed: true,
  alertSecurity: true,
  alertLowStock: true,
  dispatchLocked: false,
  dispatchLockReason:
    "Fulfillment temporarily paused for maintenance. Pending orders will resume shortly.",
};

export const MOCK_WEBHOOK_LOGS: WebhookLogEntry[] = [
  {
    id: "wh-1",
    source: "paystack",
    event: "charge.success",
    reference: "RD-1049-PS8812",
    trackingCode: "RD-1049",
    status: "verified",
    outcome: "Dispatched to Bundle Server",
    payloadSummary: "GHS 25.00 • 0248192045 • MTN 5 GB",
    createdAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
  },
  {
    id: "wh-2",
    source: "bundle-server",
    event: "order.delivered",
    reference: "bs-1049-API",
    trackingCode: "RD-1049",
    status: "delivered",
    outcome: "Order marked delivered & customer updated",
    payloadSummary: "MTN 5 GB credited in 48s",
    createdAt: new Date(Date.now() - 1000 * 60 * 13).toISOString(),
  },
  {
    id: "wh-3",
    source: "bundle-server",
    event: "order.failed",
    reference: "bs-2103-API",
    trackingCode: "RD-2103",
    status: "failed",
    outcome: "Telegram alert sent to admin",
    payloadSummary: "AT gateway timeout on 0274419082",
    createdAt: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
  },
];

export const MOCK_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "audit-1",
    actorEmail: "admin@rosedata.gh",
    action: "order_retry",
    target: "RD-2103",
    details: "Retried fulfillment via Bundle Server",
    createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
  },
  {
    id: "audit-2",
    actorEmail: "admin@rosedata.gh",
    action: "banner_update",
    target: "Top Marquee",
    details: "Updated announcement banner text",
    createdAt: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
  },
];

export interface AdminOverviewPayload {
  timeframe: AdminTimeframe;
  kpis: {
    grossRevenueGhs: number;
    todaysRevenueGhs: number;
    netProfitGhs: number;
    totalOrders: number;
    deliveredCount: number;
    processingCount: number;
    awaitingCount: number;
    failedOrPendingCount: number;
    ordersTodayTotal: number;
    ordersTodayDelivered: number;
    ordersTodayProcessing: number;
    gbSoldToday: number;
    gbSoldTimeframe: number;
    gbByNetwork: Record<"MTN" | "Telecel" | "AT", number>;
  };
  stockWallet: BundleServerWalletSummary;
  health: {
    paystackWebhook: "Healthy" | "Configured" | "Missing Key";
    supabaseDb: "Connected" | "Mock Fallback";
    bundleServer: "Configured" | "Preview Mode";
    networkStatuses: NetworkStatusMap;
    dispatchLocked: boolean;
  };
  activeAnnouncement: {
    id: string;
    title: string;
    message: string;
    priority: string;
  } | null;
  badges: {
    totalOrders: number;
    awaitingCount: number;
    webhooksCount: number;
  };
  recentOrders: AdminOrder[];
  auditLogs: AuditLogEntry[];
}