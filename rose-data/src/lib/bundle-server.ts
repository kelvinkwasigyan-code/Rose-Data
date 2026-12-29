import type { DataBundle, NetworkId } from "@/data/bundles";

export type BundleServerNetwork = "YELLO" | "TELECEL" | "AT_PREMIUM";

const NETWORK_MAP: Record<NetworkId, BundleServerNetwork> = {
  MTN: "YELLO",
  Telecel: "TELECEL",
  AT: "AT_PREMIUM",
};

const REVERSE_NETWORK_MAP: Record<string, NetworkId> = {
  YELLO: "MTN",
  MTN: "MTN",
  TELECEL: "Telecel",
  AT_PREMIUM: "AT",
  AT: "AT",
};

export function toBundleServerNetwork(network: NetworkId): BundleServerNetwork {
  return NETWORK_MAP[network];
}

export function fromBundleServerNetwork(network: string): NetworkId | null {
  return REVERSE_NETWORK_MAP[network.toUpperCase()] ?? null;
}

export function toBundleServerCode(bundleId: string): string {
  return bundleId.toUpperCase();
}

function getConfig() {
  const baseUrl = (
    process.env.BUNDLE_SERVER_API_URL ||
    process.env.BUNDLESERVER_API_URL ||
    "https://bundleserver.com"
  ).replace(/\/+$/, "");
  const apiKey =
    process.env.BUNDLE_SERVER_API_KEY || process.env.BUNDLESERVER_API_KEY;
  return { baseUrl, apiKey };
}

export function isBundleServerConfigured(): boolean {
  return Boolean(
    process.env.BUNDLE_SERVER_API_KEY || process.env.BUNDLESERVER_API_KEY
  );
}

export interface BundleServerWalletData {
  reseller_id: string;
  username: string;
  business_name: string;
  stock_balance_ghs: number;
  earned_profit_ghs: number;
  currency: string;
}

export async function getStockWalletBalance(): Promise<{
  ok: boolean;
  data?: BundleServerWalletData;
  error?: string;
}> {
  const { baseUrl, apiKey } = getConfig();
  if (!apiKey) return { ok: false, error: "BUNDLE_SERVER_API_KEY not set" };

  try {
    const res = await fetch(`${baseUrl}/api/v1/wallet`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });
    const json = (await res.json()) as {
      message?: string;
      data?: BundleServerWalletData;
    };
    if (!res.ok || !json.data) {
      return {
        ok: false,
        error: json.message ?? "Failed to fetch Stock Wallet balance",
      };
    }
    return { ok: true, data: json.data };
  } catch {
    return { ok: false, error: "Network error contacting Bundle Server" };
  }
}

export interface ProviderBundleItem {
  bundle_code: string;
  network: string;
  network_name?: string;
  capacity_gb: number;
  wholesale_price_ghs: number;
  validity?: string;
}

function getBundleTagline(capacityGb: number, network: NetworkId): string {
  if (capacityGb <= 2) {
    return "Light browsing, WhatsApp & daily essentials";
  }
  if (capacityGb <= 4) {
    return "Smooth social feeds, music & video calls";
  }
  if (capacityGb <= 6) {
    return `Our best-selling everyday ${network} data pack`;
  }
  if (capacityGb <= 12) {
    return "Heavy streaming, remote work & cloud sync";
  }
  if (capacityGb <= 25) {
    return "Extended streaming, downloads & creator workflows";
  }
  if (capacityGb <= 50) {
    return "High-capacity data for heavy streaming & teams";
  }
  return "Ultra-high capacity for offices & power users";
}

export async function fetchAvailableBundles(): Promise<
  (DataBundle & { wholesaleCostGhs: number })[] | null
> {
  const { baseUrl, apiKey } = getConfig();
  if (!apiKey) return null;

  try {
    const res = await fetch(`${baseUrl}/api/v1/bundles`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });
    const json = (await res.json()) as {
      data?: ProviderBundleItem[];
    };
    if (!res.ok || !Array.isArray(json.data)) return null;

    const mapped: (DataBundle & { wholesaleCostGhs: number })[] = [];
    for (const item of json.data) {
      const network = fromBundleServerNetwork(item.network);
      if (!network) continue;
      const capacity = Number(item.capacity_gb);
      const wholesale = Number(item.wholesale_price_ghs);
      if (!Number.isFinite(capacity) || !Number.isFinite(wholesale)) continue;

      const cleanValidity = (item.validity || "90 Days")
        .replace(/no\s+expiry\s*\(\s*90\s*days?\s*\)/gi, "90 Days")
        .replace(/^no[n]?-?\s*expiry$/i, "90 Days")
        .trim() || "90 Days";

      mapped.push({
        id: item.bundle_code,
        network,
        volume: `${capacity} GB`,
        wholesaleCostGhs: wholesale,
        priceGhs: wholesale,
        validity: cleanValidity,
        tagline: getBundleTagline(capacity, network),
        popular: capacity === 5,
      });
    }

    return mapped.length > 0 ? mapped : null;
  } catch {
    return null;
  }
}

export async function dispatchBundleServerOrder(params: {
  network: NetworkId;
  bundleId: string;
  recipientPhone: string;
  reference: string;
  customerName?: string;
}): Promise<{
  accepted: boolean;
  statusCode: number;
  providerReference?: string;
  orderStatus?: string;
  error?: string;
}> {
  const { baseUrl, apiKey } = getConfig();
  if (!apiKey) {
    return { accepted: false, statusCode: 0, error: "Not configured" };
  }

  try {
    const res = await fetch(`${baseUrl}/api/v1/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        network: toBundleServerNetwork(params.network),
        bundle_code: toBundleServerCode(params.bundleId),
        recipient_phone: params.recipientPhone,
        reference: params.reference,
        ...(params.customerName ? { customer_name: params.customerName } : {}),
      }),
    });

    const json = (await res.json().catch(() => ({}))) as {
      message?: string;
      reference?: string;
      order_status?: string;
    };

    if (res.status === 402) {
      return {
        accepted: false,
        statusCode: 402,
        error: "Insufficient Bundle Server Stock Wallet balance",
      };
    }

    if (!res.ok) {
      return {
        accepted: false,
        statusCode: res.status,
        error: json.message ?? "Bundle Server order rejected",
      };
    }

    return {
      accepted: true,
      statusCode: res.status,
      providerReference: json.reference,
      orderStatus: json.order_status ?? "processing",
    };
  } catch {
    return {
      accepted: false,
      statusCode: 502,
      error: "Network error calling Bundle Server",
    };
  }
}

export async function checkBundleServerOrderStatus(reference: string): Promise<{
  ok: boolean;
  status?: string;
  providerReference?: string;
  failureReason?: string | null;
}> {
  const { baseUrl, apiKey } = getConfig();
  if (!apiKey) return { ok: false };

  try {
    const res = await fetch(
      `${baseUrl}/api/v1/orders/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${apiKey}` },
        cache: "no-store",
      }
    );
    const json = (await res.json()) as {
      data?: {
        reference?: string;
        status?: string;
        failure_reason?: string | null;
      };
    };
    if (!res.ok || !json.data) return { ok: false };
    return {
      ok: true,
      status: json.data.status,
      providerReference: json.data.reference,
      failureReason: json.data.failure_reason ?? null,
    };
  } catch {
    return { ok: false };
  }
}