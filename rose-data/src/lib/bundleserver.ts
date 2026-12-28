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
  const baseUrl =
    process.env.BUNDLESERVER_API_URL?.replace(/\/+$/, "") ||
    "https://bundleserver.com";
  const apiKey = process.env.BUNDLESERVER_API_KEY;
  return { baseUrl, apiKey };
}

export function isBundleServerConfigured(): boolean {
  return Boolean(process.env.BUNDLESERVER_API_KEY);
}

interface ProviderBundleItem {
  bundle_code: string;
  network: string;
  network_name?: string;
  capacity_gb: number;
  wholesale_price_ghs: number;
  validity?: string;
}

export async function getBundleServerCatalog(): Promise<DataBundle[] | null> {
  const { baseUrl, apiKey } = getConfig();
  if (!apiKey) return null;

  try {
    const res = await fetch(`${baseUrl}/api/v1/bundles`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });
    const json = (await res.json()) as {
      status?: string;
      data?: ProviderBundleItem[];
    };
    if (!res.ok || !Array.isArray(json.data)) return null;

    const mapped: DataBundle[] = [];
    for (const item of json.data) {
      const network = fromBundleServerNetwork(item.network);
      if (!network) continue;
      const capacity = Number(item.capacity_gb);
      const price = Number(item.wholesale_price_ghs);
      if (!Number.isFinite(capacity) || !Number.isFinite(price)) continue;

      mapped.push({
        id: item.bundle_code,
        network,
        volume: `${capacity} GB`,
        priceGhs: price,
        validity: item.validity || "Non-Expiry",
        tagline: `Instant ${item.network_name || network} ${capacity} GB data pack`,
        popular: capacity === 5,
      });
    }

    return mapped.length > 0 ? mapped : null;
  } catch {
    return null;
  }
}

export async function getBundleServerWallet(): Promise<{
  ok: boolean;
  data?: {
    reseller_id: string;
    username: string;
    business_name: string;
    stock_balance_ghs: number;
    earned_profit_ghs: number;
    currency: string;
  };
  error?: string;
}> {
  const { baseUrl, apiKey } = getConfig();
  if (!apiKey) return { ok: false, error: "BUNDLESERVER_API_KEY not set" };

  try {
    const res = await fetch(`${baseUrl}/api/v1/wallet`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });
    const json = (await res.json()) as {
      status?: string;
      message?: string;
      data?: {
        reseller_id: string;
        username: string;
        business_name: string;
        stock_balance_ghs: number;
        earned_profit_ghs: number;
        currency: string;
      };
    };
    if (!res.ok || !json.data) {
      return { ok: false, error: json.message ?? "Failed to fetch wallet" };
    }
    return { ok: true, data: json.data };
  } catch {
    return { ok: false, error: "Network error contacting Bundle Server" };
  }
}

export async function verifyBundleServerPhone(
  phoneNumber: string,
  network?: NetworkId
): Promise<{ ok: boolean; data?: Record<string, unknown>; error?: string }> {
  const { baseUrl, apiKey } = getConfig();
  if (!apiKey) return { ok: false, error: "BUNDLESERVER_API_KEY not set" };

  try {
    const res = await fetch(`${baseUrl}/api/v1/verify`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        phone_number: phoneNumber,
        ...(network ? { network } : {}),
      }),
    });
    const json = (await res.json()) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        error: (json.message as string) ?? "Verification failed",
      };
    }
    return { ok: true, data: json };
  } catch {
    return { ok: false, error: "Network error verifying phone" };
  }
}

export async function placeBundleServerOrder(params: {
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
      status?: string;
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

export async function getBundleServerOrderStatus(reference: string): Promise<{
  ok: boolean;
  status?: string;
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
      data?: { status?: string; failure_reason?: string | null };
    };
    if (!res.ok || !json.data) return { ok: false };
    return {
      ok: true,
      status: json.data.status,
      failureReason: json.data.failure_reason ?? null,
    };
  } catch {
    return { ok: false };
  }
}