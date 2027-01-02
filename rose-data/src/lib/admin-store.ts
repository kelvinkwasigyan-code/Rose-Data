import {
  DEFAULT_STORE_SETTINGS,
  getWalletHealthStatus,
  MOCK_ADMIN_BUNDLES,
  MOCK_PROMO_CODES,
  type AdminBundle,
  type AdminOrder,
  type AdminOrderStatus,
  type AuditLogEntry,
  type BundleServerWalletSummary,
  type PromoCode,
  type StorefrontSettings,
  type WebhookLogEntry,
} from "./admin-types";
import {
  checkBundleServerOrderStatus,
  fetchAvailableBundles,
  getStockWalletBalance,
  isBundleServerConfigured,
} from "./bundle-server";
import { getSupabaseAdmin } from "./supabase";

// Live in-memory stores (empty until real orders/events arrive)
let memoryOrders: AdminOrder[] = [];
let memoryBundles: AdminBundle[] = [...MOCK_ADMIN_BUNDLES];
let memoryPromos: PromoCode[] = [...MOCK_PROMO_CODES];
let memorySettings: StorefrontSettings = { ...DEFAULT_STORE_SETTINGS };
let memoryAuditLogs: AuditLogEntry[] = [];
let memoryWebhookLogs: WebhookLogEntry[] = [];

export async function recordAuditLog(
  actorEmail: string,
  action: string,
  target: string,
  details: string
): Promise<void> {
  const entry: AuditLogEntry = {
    id: `audit-${Date.now()}`,
    actorEmail: actorEmail || "admin@rosedata.gh",
    action,
    target,
    details,
    createdAt: new Date().toISOString(),
  };

  memoryAuditLogs = [entry, ...memoryAuditLogs].slice(0, 50);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("admin_audit_logs").insert({
      actor_email: entry.actorEmail,
      action: entry.action,
      target: entry.target,
      details: entry.details,
    });
  }
}

export async function getAuditLogs(): Promise<AuditLogEntry[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("admin_audit_logs")
      .select("id, actor_email, action, target, details, created_at")
      .order("created_at", { ascending: false })
      .limit(30);

    if (!error && data) {
      return data.map((row) => ({
        id: row.id as string,
        actorEmail: row.actor_email as string,
        action: row.action as string,
        target: row.target as string,
        details: row.details as string,
        createdAt: row.created_at as string,
      }));
    }
  }
  return memoryAuditLogs;
}

export async function clearAuditLogs(): Promise<void> {
  memoryAuditLogs = [];
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from("admin_audit_logs")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
  }
}

export async function recordWebhookLog(entry: {
  source: "paystack" | "bundle-server";
  event: string;
  reference: string;
  trackingCode?: string;
  status: string;
  outcome: string;
  payloadSummary?: string;
}): Promise<void> {
  const item: WebhookLogEntry = {
    id: `wh-${Date.now()}`,
    ...entry,
    createdAt: new Date().toISOString(),
  };
  memoryWebhookLogs = [item, ...memoryWebhookLogs].slice(0, 60);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("webhook_logs").insert({
      source: item.source,
      event: item.event,
      reference: item.reference,
      tracking_code: item.trackingCode || null,
      status: item.status,
      outcome: item.outcome,
      payload_summary: item.payloadSummary || null,
    });
  }
}

export async function getWebhookLogs(): Promise<WebhookLogEntry[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("webhook_logs")
      .select(
        "id, source, event, reference, tracking_code, status, outcome, payload_summary, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(60);

    if (!error && data) {
      return data.map((row) => ({
        id: row.id as string,
        source: row.source === "bundle-server" ? "bundle-server" : "paystack",
        event: row.event as string,
        reference: row.reference as string,
        trackingCode: (row.tracking_code as string) ?? undefined,
        status: row.status as string,
        outcome: row.outcome as string,
        payloadSummary: (row.payload_summary as string) ?? undefined,
        createdAt: row.created_at as string,
      }));
    }
  }
  return memoryWebhookLogs;
}

export async function getBundleServerStockSummary(): Promise<BundleServerWalletSummary> {
  if (!isBundleServerConfigured()) {
    const previewBalance = 245.5;
    return {
      configured: false,
      businessName: "Bundle Server (Preview)",
      balanceGhs: previewBalance,
      earnedProfitGhs: 18.0,
      status: getWalletHealthStatus(previewBalance),
      note: "Preview balance — connect Bundle Server API for live stock",
    };
  }

  const bs = await getStockWalletBalance();
  if (bs.ok && bs.data) {
    const balance = Number(bs.data.stock_balance_ghs);
    return {
      configured: true,
      businessName: bs.data.business_name || "Bundle Server",
      balanceGhs: balance,
      earnedProfitGhs: Number(bs.data.earned_profit_ghs ?? 0),
      status: getWalletHealthStatus(balance),
      note: `Live Stock Wallet (${bs.data.username})`,
    };
  }

  return {
    configured: true,
    businessName: "Bundle Server",
    balanceGhs: 0,
    earnedProfitGhs: 0,
    status: "Critical",
    note: bs.error ?? "Unable to fetch Stock Wallet balance",
  };
}

export async function getStoreSettings(): Promise<StorefrontSettings> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("store_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    if (!error && data) {
      return {
        marqueeText:
          (data.marquee_text as string) ?? DEFAULT_STORE_SETTINGS.marqueeText,
        marqueeEnabled: Boolean(data.marquee_enabled),
        maintenanceMode: Boolean(data.maintenance_mode),
        maintenanceMessage:
          (data.maintenance_message as string) ??
          DEFAULT_STORE_SETTINGS.maintenanceMessage,
        paystackFeeMode:
          data.paystack_fee_mode === "pass_to_customer"
            ? "pass_to_customer"
            : "absorb",
        telegramChatId: (data.telegram_chat_id as string) ?? "",
        alertEmail: (data.alert_email as string) ?? "",
        alertNewPaid: Boolean(data.alert_new_paid),
        alertFailed: Boolean(data.alert_failed),
        alertSecurity: Boolean(data.alert_security),
        alertLowStock: Boolean(data.alert_low_stock),
        dispatchLocked: Boolean(data.dispatch_locked),
        dispatchLockReason:
          (data.dispatch_lock_reason as string) ??
          DEFAULT_STORE_SETTINGS.dispatchLockReason,
        adminPasswordHash:
          (data.admin_password_hash as string | null) ?? undefined,
        adminPinHash:
          (data.admin_pin_hash as string | null) ?? undefined,
      };
    }
  }
  return memorySettings;
}

export async function saveStoreSettings(
  patch: Partial<StorefrontSettings>
): Promise<StorefrontSettings> {
  const current = await getStoreSettings();
  const next: StorefrontSettings = { ...current, ...patch };
  memorySettings = next;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("store_settings").upsert(
      {
        id: "default",
        marquee_text: next.marqueeText,
        marquee_enabled: next.marqueeEnabled,
        maintenance_mode: next.maintenanceMode,
        maintenance_message: next.maintenanceMessage,
        paystack_fee_mode: next.paystackFeeMode,
        telegram_chat_id: next.telegramChatId || null,
        alert_email: next.alertEmail || null,
        alert_new_paid: next.alertNewPaid,
        alert_failed: next.alertFailed,
        alert_security: next.alertSecurity,
        alert_low_stock: next.alertLowStock,
        dispatch_locked: next.dispatchLocked,
        dispatch_lock_reason: next.dispatchLockReason,
        ...(next.adminPasswordHash !== undefined
          ? { admin_password_hash: next.adminPasswordHash }
          : {}),
        ...(next.adminPinHash !== undefined
          ? { admin_pin_hash: next.adminPinHash || null }
          : {}),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );
  }

  return next;
}

function normalizeBundleVolumeKey(network: string, volume: string): string {
  const cleanVol = volume
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(/^(\d+)\.0+(GB|MB)$/i, "$1$2");
  return `${network.toUpperCase()}:${cleanVol}`;
}

export async function getAdminBundles(): Promise<AdminBundle[]> {
  let dbBundles: AdminBundle[] = [];
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("bundles")
      .select(
        "id, network, volume, wholesale_cost_ghs, price_ghs, validity, tagline, in_stock, popular"
      )
      .eq("active", true)
      .order("price_ghs", { ascending: true });

    if (!error && data) {
      dbBundles = data.map((row) => ({
        id: row.id as string,
        network: row.network as AdminBundle["network"],
        volume: row.volume as string,
        wholesaleCostGhs: Number(row.wholesale_cost_ghs ?? 0),
        priceGhs: Number(row.price_ghs),
        validity: row.validity as string,
        tagline: row.tagline as string,
        inStock: row.in_stock !== false,
        popular: Boolean(row.popular),
      }));
    } else if (error) {
      // Fallback for older bundles table without wholesale_cost_ghs / in_stock columns
      const { data: baseData, error: baseError } = await supabase
        .from("bundles")
        .select("id, network, volume, price_ghs, validity, tagline, popular")
        .eq("active", true)
        .order("price_ghs", { ascending: true });

      if (!baseError && baseData) {
        dbBundles = baseData.map((row) => ({
          id: row.id as string,
          network: row.network as AdminBundle["network"],
          volume: row.volume as string,
          wholesaleCostGhs: 0,
          priceGhs: Number(row.price_ghs),
          validity: row.validity as string,
          tagline: row.tagline as string,
          inStock: true,
          popular: Boolean(row.popular),
        }));
      }
    }
  }

  const savedByExactId = new Map<string, AdminBundle>();
  const savedById = new Map<string, AdminBundle>();
  const savedByNetVol = new Map<string, AdminBundle>();
  for (const b of memoryBundles) {
    savedByExactId.set(b.id, b);
    savedById.set(b.id.toUpperCase(), b);
    savedByNetVol.set(normalizeBundleVolumeKey(b.network, b.volume), b);
  }
  // Authoritative database rows always win over in-memory defaults;
  // prefer uppercase/exact provider IDs over legacy lowercase duplicates
  const sortedDbBundles = [...dbBundles].sort((a, b) => {
    const aUpper = a.id === a.id.toUpperCase() ? 1 : 0;
    const bUpper = b.id === b.id.toUpperCase() ? 1 : 0;
    return aUpper - bUpper;
  });
  for (const b of sortedDbBundles) {
    savedByExactId.set(b.id, b);
    savedById.set(b.id.toUpperCase(), b);
    savedByNetVol.set(normalizeBundleVolumeKey(b.network, b.volume), b);
  }

  if (isBundleServerConfigured()) {
    const providerCatalog = await fetchAvailableBundles();
    if (providerCatalog && providerCatalog.length > 0) {
      memoryBundles = providerCatalog.map((p) => {
        const netVolKey = normalizeBundleVolumeKey(p.network, p.volume);
        const existing =
          savedByExactId.get(p.id) ??
          savedById.get(p.id.toUpperCase()) ??
          savedByNetVol.get(netVolKey);
        if (existing) {
          return {
            ...existing,
            id: p.id,
            network: p.network,
            volume: p.volume,
            wholesaleCostGhs: p.wholesaleCostGhs,
            validity: p.validity || existing.validity,
            tagline: p.tagline || existing.tagline,
          };
        }
        return {
          id: p.id,
          network: p.network,
          volume: p.volume,
          wholesaleCostGhs: p.wholesaleCostGhs,
          priceGhs: Number((p.wholesaleCostGhs * 1.15).toFixed(2)),
          validity: p.validity,
          tagline: p.tagline,
          inStock: true,
          popular: p.popular,
        };
      });

      return memoryBundles;
    }
  }

  if (dbBundles.length > 0) {
    const merged = memoryBundles.map((m) => {
      const netVolKey = normalizeBundleVolumeKey(m.network, m.volume);
      return savedById.get(m.id.toUpperCase()) ?? savedByNetVol.get(netVolKey) ?? m;
    });
    const mergedIds = new Set(merged.map((b) => b.id.toUpperCase()));
    for (const db of dbBundles) {
      if (!mergedIds.has(db.id.toUpperCase())) {
        merged.push(db);
      }
    }
    return merged;
  }

  return memoryBundles;
}

export async function upsertAdminBundle(
  bundle: AdminBundle
): Promise<AdminBundle> {
  const targetKey = normalizeBundleVolumeKey(bundle.network, bundle.volume);
  const exists = memoryBundles.some(
    (b) =>
      b.id.toUpperCase() === bundle.id.toUpperCase() ||
      normalizeBundleVolumeKey(b.network, b.volume) === targetKey
  );
  memoryBundles = exists
    ? memoryBundles.map((b) =>
        b.id.toUpperCase() === bundle.id.toUpperCase() ||
        normalizeBundleVolumeKey(b.network, b.volume) === targetKey
          ? bundle
          : b
      )
    : [bundle, ...memoryBundles];

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase.from("bundles").upsert(
      {
        id: bundle.id,
        network: bundle.network,
        volume: bundle.volume,
        wholesale_cost_ghs: bundle.wholesaleCostGhs,
        price_ghs: bundle.priceGhs,
        validity: bundle.validity,
        tagline: bundle.tagline,
        in_stock: bundle.inStock,
        popular: Boolean(bundle.popular),
        active: true,
      },
      { onConflict: "id" }
    );
    if (error) {
      const { error: baseErr } = await supabase.from("bundles").upsert(
        {
          id: bundle.id,
          network: bundle.network,
          volume: bundle.volume,
          price_ghs: bundle.priceGhs,
          validity: bundle.validity,
          tagline: bundle.tagline,
          popular: Boolean(bundle.popular),
          active: true,
        },
        { onConflict: "id" }
      );
      if (baseErr) {
        throw new Error(`Failed to save bundle: ${baseErr.message}`);
      }
    }

    // Keep any legacy rows for the same network + volume in sync so stale rows never override this price
    const { data: sameNetworkRows } = await supabase
      .from("bundles")
      .select("id, network, volume")
      .eq("network", bundle.network)
      .eq("active", true);
    if (sameNetworkRows && sameNetworkRows.length > 0) {
      const duplicateIds = sameNetworkRows
        .filter(
          (row) =>
            String(row.id).toUpperCase() !== bundle.id.toUpperCase() &&
            normalizeBundleVolumeKey(
              String(row.network),
              String(row.volume)
            ) === targetKey
        )
        .map((row) => String(row.id));
      if (duplicateIds.length > 0) {
        await supabase
          .from("bundles")
          .update({ active: false, price_ghs: bundle.priceGhs })
          .in("id", duplicateIds);
      }
    }
  }
  return bundle;
}

export async function deleteAdminBundle(id: string): Promise<void> {
  memoryBundles = memoryBundles.filter((b) => b.id !== id);
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("bundles").update({ active: false }).eq("id", id);
  }
}

export async function syncBundleBaseCosts(): Promise<{
  synced: number;
  bundles: AdminBundle[];
  fromProvider: boolean;
}> {
  const providerCatalog = await fetchAvailableBundles();
  const current = await getAdminBundles();

  if (!providerCatalog || providerCatalog.length === 0) {
    return { synced: 0, bundles: current, fromProvider: false };
  }

  const byId = new Map<string, AdminBundle>();
  for (const b of current) {
    byId.set(b.id.toUpperCase(), b);
  }

  let syncedCount = 0;
  for (const p of providerCatalog) {
    const key = p.id.toUpperCase();
    const existing = byId.get(key);
    const updated: AdminBundle = existing
      ? {
          ...existing,
          wholesaleCostGhs: p.wholesaleCostGhs,
          validity: p.validity || existing.validity,
        }
      : {
          id: p.id,
          network: p.network,
          volume: p.volume,
          wholesaleCostGhs: p.wholesaleCostGhs,
          priceGhs: Number((p.wholesaleCostGhs * 1.15).toFixed(2)),
          validity: p.validity,
          tagline: p.tagline,
          inStock: true,
          popular: p.popular,
        };
    await upsertAdminBundle(updated);
    byId.set(key, updated);
    syncedCount += 1;
  }

  const updatedList = await getAdminBundles();
  return { synced: syncedCount, bundles: updatedList, fromProvider: true };
}

export async function getPromoCodes(): Promise<PromoCode[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("promo_codes")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      return data.map((row) => ({
        id: row.id as string,
        code: row.code as string,
        discountType:
          row.discount_type === "flat" ? "flat" : "percent",
        discountValue: Number(row.discount_value),
        active: Boolean(row.active),
        expiresAt: (row.expires_at as string) ?? "",
        usageLimit:
          row.usage_limit === null ? null : Number(row.usage_limit),
        usedCount: Number(row.used_count ?? 0),
      }));
    }
  }
  return memoryPromos;
}

export async function createPromoCode(
  input: Omit<PromoCode, "id" | "usedCount">
): Promise<PromoCode> {
  const created: PromoCode = {
    ...input,
    id: `promo-${Date.now()}`,
    code: input.code.trim().toUpperCase(),
    usedCount: 0,
  };
  memoryPromos = [created, ...memoryPromos];

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("promo_codes")
      .insert({
        code: created.code,
        discount_type: created.discountType,
        discount_value: created.discountValue,
        active: created.active,
        expires_at: created.expiresAt || null,
        usage_limit: created.usageLimit,
      })
      .select("id")
      .single();
    if (data?.id) created.id = data.id as string;
  }

  return created;
}

export async function togglePromoCode(
  id: string,
  active: boolean
): Promise<void> {
  memoryPromos = memoryPromos.map((p) => (p.id === id ? { ...p, active } : p));
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("promo_codes").update({ active }).eq("id", id);
  }
}

export async function deletePromoCode(id: string): Promise<void> {
  memoryPromos = memoryPromos.filter((p) => p.id !== id);
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("promo_codes").delete().eq("id", id);
  }
}

export async function validatePromoCode(
  rawCode: string,
  basePriceGhs: number
): Promise<{
  valid: boolean;
  promo?: PromoCode;
  discountGhs: number;
  finalPriceGhs: number;
  error?: string;
}> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return {
      valid: false,
      discountGhs: 0,
      finalPriceGhs: basePriceGhs,
      error: "Enter a promo code.",
    };
  }

  const promos = await getPromoCodes();
  const match = promos.find((p) => p.code.toUpperCase() === code);
  if (!match || !match.active) {
    return {
      valid: false,
      discountGhs: 0,
      finalPriceGhs: basePriceGhs,
      error: "Invalid or inactive promo code.",
    };
  }

  if (match.expiresAt) {
    const today = new Date().toISOString().slice(0, 10);
    if (match.expiresAt < today) {
      return {
        valid: false,
        discountGhs: 0,
        finalPriceGhs: basePriceGhs,
        error: "This promo code has expired.",
      };
    }
  }

  if (match.usageLimit !== null && match.usedCount >= match.usageLimit) {
    return {
      valid: false,
      discountGhs: 0,
      finalPriceGhs: basePriceGhs,
      error: "This promo code has reached its usage limit.",
    };
  }

  const rawDiscount =
    match.discountType === "percent"
      ? (basePriceGhs * match.discountValue) / 100
      : match.discountValue;
  const discountGhs = Math.min(
    Math.max(0, Number(rawDiscount.toFixed(2))),
    Math.max(0, Number((basePriceGhs - 1).toFixed(2)))
  );
  const finalPriceGhs = Number(Math.max(1, basePriceGhs - discountGhs).toFixed(2));

  return {
    valid: true,
    promo: match,
    discountGhs,
    finalPriceGhs,
  };
}

export async function incrementPromoUsage(id: string): Promise<void> {
  let nextCount = 1;
  memoryPromos = memoryPromos.map((p) => {
    if (p.id === id) {
      nextCount = p.usedCount + 1;
      return { ...p, usedCount: nextCount };
    }
    return p;
  });

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("promo_codes")
      .select("used_count")
      .eq("id", id)
      .maybeSingle();
    if (data) {
      const dbCount = Number(data.used_count ?? 0) + 1;
      await supabase
        .from("promo_codes")
        .update({ used_count: dbCount })
        .eq("id", id);
    }
  }
}

export async function getAdminOrdersList(): Promise<{
  orders: AdminOrder[];
  fromDatabase: boolean;
}> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    let rows: Record<string, unknown>[] | null = null;
    const { data, error } = await supabase
      .from("orders")
      .select(
        "tracking_code, network, bundle_id, bundle_volume, wholesale_cost_ghs, price_ghs, recipient_phone, recipient_name, gift_note, payment_method, payment_reference, provider_reference, admin_note, status, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(200);

    if (!error && data) {
      rows = data as Record<string, unknown>[];
    } else if (error) {
      // Fallback for older orders table schemas missing newer optional columns
      const { data: baseData, error: baseError } = await supabase
        .from("orders")
        .select(
          "tracking_code, network, bundle_id, bundle_volume, price_ghs, recipient_phone, payment_method, status, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(200);
      if (!baseError && baseData) {
        rows = baseData as Record<string, unknown>[];
      } else if (baseError) {
        console.error("Failed to read orders from Supabase:", baseError.message);
      }
    }

    if (rows) {
      const mapped: AdminOrder[] = rows.map((row) => ({
        trackingCode: row.tracking_code as string,
        network: row.network as AdminOrder["network"],
        bundleId: row.bundle_id as string,
        bundleVolume: row.bundle_volume as string,
        wholesaleCostGhs: Number(row.wholesale_cost_ghs ?? 0),
        priceGhs: Number(row.price_ghs),
        phoneNumber: row.recipient_phone as string,
        recipientName: (row.recipient_name as string) ?? undefined,
        giftNote: (row.gift_note as string) ?? undefined,
        paymentMethod: row.payment_method as AdminOrder["paymentMethod"],
        paystackReference:
          (row.payment_reference as string) ?? (row.tracking_code as string),
        providerReference: (row.provider_reference as string) ?? undefined,
        supplier: "Bundle Server",
        status: normalizeOrderStatus(
          row.status as string,
          (row.admin_note as string) ?? undefined,
          (row.estimated_delivery as string) ?? undefined
        ),
        adminNote: (row.admin_note as string) ?? undefined,
        createdAt: row.created_at as string,
      }));
      const seenCodes = new Set(mapped.map((o) => o.trackingCode));
      for (const mem of memoryOrders) {
        if (!seenCodes.has(mem.trackingCode)) {
          mapped.unshift(mem);
        }
      }
      return { orders: mapped, fromDatabase: true };
    }
  }
  return { orders: memoryOrders, fromDatabase: false };
}

export async function saveStorefrontOrderSafe(input: {
  trackingCode: string;
  network: AdminOrder["network"];
  bundleId: string;
  bundleVolume: string;
  wholesaleCostGhs?: number;
  priceGhs: number;
  recipientPhone: string;
  recipientName?: string;
  giftNote?: string;
  paymentMethod: AdminOrder["paymentMethod"];
  paymentReference: string;
  status: string;
  estimatedDelivery: string;
}): Promise<void> {
  const memOrder: AdminOrder = {
    trackingCode: input.trackingCode,
    network: input.network,
    bundleId: input.bundleId,
    bundleVolume: input.bundleVolume,
    wholesaleCostGhs: input.wholesaleCostGhs ?? 0,
    priceGhs: input.priceGhs,
    phoneNumber: input.recipientPhone,
    ...(input.recipientName ? { recipientName: input.recipientName } : {}),
    ...(input.giftNote ? { giftNote: input.giftNote } : {}),
    paymentMethod: input.paymentMethod,
    paystackReference: input.paymentReference,
    supplier: "Bundle Server",
    status: normalizeOrderStatus(input.status),
    createdAt: new Date().toISOString(),
  };
  const existsInMem = memoryOrders.some(
    (o) => o.trackingCode === input.trackingCode
  );
  memoryOrders = existsInMem
    ? memoryOrders.map((o) =>
        o.trackingCode === input.trackingCode ? memOrder : o
      )
    : [memOrder, ...memoryOrders];

  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  const { error } = await supabase.from("orders").upsert(
    {
      tracking_code: input.trackingCode,
      network: input.network,
      bundle_id: input.bundleId,
      bundle_volume: input.bundleVolume,
      wholesale_cost_ghs: input.wholesaleCostGhs ?? 0,
      price_ghs: input.priceGhs,
      recipient_phone: input.recipientPhone,
      recipient_name: input.recipientName ?? null,
      gift_note: input.giftNote ?? null,
      payment_method: input.paymentMethod,
      payment_reference: input.paymentReference,
      status: input.status,
      estimated_delivery: input.estimatedDelivery,
    },
    { onConflict: "tracking_code" }
  );

  if (error) {
    const retryStatus =
      error.code === "23514" || error.message.includes("orders_status_check")
        ? toLegacyOrderStatus(input.status)
        : input.status;

    const { error: retryErr } = await supabase.from("orders").upsert(
      {
        tracking_code: input.trackingCode,
        network: input.network,
        bundle_id: input.bundleId,
        bundle_volume: input.bundleVolume,
        wholesale_cost_ghs: input.wholesaleCostGhs ?? 0,
        price_ghs: input.priceGhs,
        recipient_phone: input.recipientPhone,
        recipient_name: input.recipientName ?? null,
        gift_note: input.giftNote ?? null,
        payment_method: input.paymentMethod,
        payment_reference: input.paymentReference,
        status: retryStatus,
        estimated_delivery: input.estimatedDelivery,
      },
      { onConflict: "tracking_code" }
    );

    if (retryErr) {
      // Fallback for older orders table missing optional columns
      const { error: baseErr } = await supabase.from("orders").upsert(
        {
          tracking_code: input.trackingCode,
          network: input.network,
          bundle_id: input.bundleId,
          bundle_volume: input.bundleVolume,
          price_ghs: input.priceGhs,
          recipient_phone: input.recipientPhone,
          payment_method: input.paymentMethod,
          status: retryStatus,
          estimated_delivery: input.estimatedDelivery,
        },
        { onConflict: "tracking_code" }
      );
      if (baseErr) {
        console.error("Failed to save order to Supabase:", baseErr.message);
      }
    }
  }
}

function normalizeOrderStatus(
  raw: string,
  adminNote?: string,
  estimatedDelivery?: string
): AdminOrderStatus {
  if (raw === "placed") {
    const note = `${adminNote ?? ""} ${estimatedDelivery ?? ""}`.toLowerCase();
    if (note.includes("refund")) return "refunded";
    if (note.includes("fail") || note.includes("identical order")) return "failed";
    return "pending";
  }
  if (raw === "confirmed") return "paid";
  if (raw === "dispatched") return "processing";
  if (raw === "on_hold") return "failed";
  if (
    raw === "pending" ||
    raw === "paid" ||
    raw === "processing" ||
    raw === "delivered" ||
    raw === "failed" ||
    raw === "refunded"
  ) {
    return raw;
  }
  return "pending";
}

function toLegacyOrderStatus(status: string): string {
  if (status === "paid") return "confirmed";
  if (status === "processing") return "dispatched";
  if (status === "pending") return "placed";
  if (status === "delivered") return "delivered";
  return "placed";
}

export async function updateAdminOrderRecord(
  trackingCode: string,
  patch: {
    status?: AdminOrderStatus;
    providerReference?: string;
    paymentReference?: string;
    estimatedDelivery?: string;
    adminNote?: string;
  }
): Promise<void> {
  memoryOrders = memoryOrders.map((o) =>
    o.trackingCode === trackingCode
      ? {
          ...o,
          ...(patch.status ? { status: patch.status } : {}),
          ...(patch.providerReference
            ? { providerReference: patch.providerReference }
            : {}),
          ...(patch.paymentReference
            ? { paystackReference: patch.paymentReference }
            : {}),
          ...(patch.adminNote !== undefined
            ? { adminNote: patch.adminNote }
            : {}),
        }
      : o
  );

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const fullUpdate = {
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.providerReference
        ? { provider_reference: patch.providerReference }
        : {}),
      ...(patch.paymentReference
        ? { payment_reference: patch.paymentReference }
        : {}),
      ...(patch.estimatedDelivery !== undefined
        ? { estimated_delivery: patch.estimatedDelivery }
        : {}),
      ...(patch.adminNote !== undefined ? { admin_note: patch.adminNote } : {}),
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("orders")
      .update(fullUpdate)
      .eq("tracking_code", trackingCode);

    if (error) {
      const mappedStatus =
        patch.status &&
        (error.code === "23514" || error.message.includes("orders_status_check"))
          ? toLegacyOrderStatus(patch.status)
          : patch.status;

      const { error: statusRetryErr } = await supabase
        .from("orders")
        .update({
          ...fullUpdate,
          ...(mappedStatus ? { status: mappedStatus } : {}),
        })
        .eq("tracking_code", trackingCode);

      if (statusRetryErr) {
        // Fallback for older orders table missing optional columns
        const coreUpdate: Record<string, unknown> = {
          ...(mappedStatus ? { status: mappedStatus } : {}),
          ...(patch.estimatedDelivery !== undefined
            ? { estimated_delivery: patch.estimatedDelivery }
            : {}),
        };
        if (Object.keys(coreUpdate).length > 0) {
          const { error: coreErr } = await supabase
            .from("orders")
            .update(coreUpdate)
            .eq("tracking_code", trackingCode);
          if (coreErr) {
            console.error("Failed to update order in Supabase:", coreErr.message);
          }
        }
      }
    }
  }
}

export async function createManualOrderRecord(
  order: AdminOrder
): Promise<void> {
  memoryOrders = [order, ...memoryOrders];

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("orders").insert({
      tracking_code: order.trackingCode,
      network: order.network,
      bundle_id: order.bundleId,
      bundle_volume: order.bundleVolume,
      wholesale_cost_ghs: order.wholesaleCostGhs,
      price_ghs: order.priceGhs,
      recipient_phone: order.phoneNumber,
      recipient_name: order.recipientName || null,
      gift_note: order.giftNote || null,
      payment_method: order.paymentMethod,
      payment_reference: order.paystackReference,
      provider_reference: order.providerReference || null,
      supplier: order.supplier,
      admin_note: order.adminNote || null,
      status: order.status,
      estimated_delivery: "Manual admin dispatch",
    });
  }
}

const lastOrderSyncMs = new Map<string, number>();

export async function syncInFlightOrdersWithBundleServer(
  orders: AdminOrder[]
): Promise<AdminOrder[]> {
  if (!isBundleServerConfigured() || orders.length === 0) return orders;

  const now = Date.now();
  const cutoff = now - 48 * 60 * 60 * 1000;
  const targets = orders
    .filter((o) => {
      if (o.status !== "processing" && o.status !== "paid") return false;
      if (o.providerReference?.startsWith("TEST-")) return false;
      const createdMs = new Date(o.createdAt).getTime();
      if (Number.isFinite(createdMs) && createdMs < cutoff) return false;
      const last = lastOrderSyncMs.get(o.trackingCode) ?? 0;
      return now - last >= 10_000;
    })
    .slice(0, 5);

  if (targets.length === 0) return orders;

  const updates = new Map<string, Partial<AdminOrder>>();
  await Promise.allSettled(
    targets.map(async (order) => {
      lastOrderSyncMs.set(order.trackingCode, now);
      const bs = await checkBundleServerOrderStatus(
        order.providerReference || order.trackingCode
      );
      if (!bs.ok || !bs.status) return;
      const raw = bs.status.toLowerCase();
      let mapped: AdminOrderStatus | null = null;
      let deliveryText = "";
      if (raw === "delivered" || raw === "completed") {
        mapped = "delivered";
        deliveryText = "Delivered to SIM";
      } else if (raw === "refunded") {
        mapped = "refunded";
        deliveryText =
          bs.failureReason || "Refunded on Bundle Server to Stock Wallet";
      } else if (raw === "failed" || raw === "cancelled") {
        mapped = "failed";
        deliveryText = bs.failureReason || "Delivery failed on Bundle Server";
      } else if (raw === "processing") {
        mapped = "processing";
        deliveryText = "Dispatched via Bundle Server";
      }

      if (
        mapped &&
        (mapped !== order.status ||
          (bs.providerReference && bs.providerReference !== order.providerReference))
      ) {
        await updateAdminOrderRecord(order.trackingCode, {
          status: mapped,
          providerReference: bs.providerReference ?? order.providerReference,
          estimatedDelivery: deliveryText,
          ...(mapped === "failed" || mapped === "refunded"
            ? { adminNote: deliveryText }
            : {}),
        });
        updates.set(order.trackingCode, {
          status: mapped,
          ...(bs.providerReference ? { providerReference: bs.providerReference } : {}),
          ...(mapped === "failed" || mapped === "refunded"
            ? { adminNote: deliveryText }
            : {}),
        });
      }
    })
  );

  if (updates.size === 0) return orders;
  return orders.map((o) => {
    const patch = updates.get(o.trackingCode);
    return patch ? { ...o, ...patch } : o;
  });
}

export async function deleteAdminOrderRecord(
  trackingCode: string
): Promise<void> {
  memoryOrders = memoryOrders.filter((o) => o.trackingCode !== trackingCode);
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("orders").delete().eq("tracking_code", trackingCode);
  }
}

export async function clearFailedOrdersRecord(): Promise<number> {
  const before = memoryOrders.length;
  memoryOrders = memoryOrders.filter((o) => o.status !== "failed");
  const removed = Math.max(0, before - memoryOrders.length);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("orders")
      .delete()
      .eq("status", "failed")
      .select("tracking_code");
    if (data) return data.length;
  }
  return removed;
}