import * as webpush from "web-push";
import { getSupabaseAdmin } from "./supabase";

export type PushRole = "customer" | "admin";

export interface StoredPushSubscription {
  endpoint: string;
  p256dh: string;
  auth: string;
  role: PushRole;
}

const memorySubscriptions = new Map<string, StoredPushSubscription>();
let vapidConfigured = false;

export function getPublicVapidKey(): string | null {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  return key || null;
}

export function isWebPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim()
  );
}

function ensureVapidConfigured(): boolean {
  if (vapidConfigured) return true;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:roseakyaao@gmail.com";

  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  vapidConfigured = true;
  return true;
}

export async function savePushSubscription(
  sub: StoredPushSubscription
): Promise<void> {
  memorySubscriptions.set(sub.endpoint, sub);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("push_subscriptions").upsert(
      {
        endpoint: sub.endpoint,
        p256dh: sub.p256dh,
        auth: sub.auth,
        role: sub.role,
      },
      { onConflict: "endpoint" }
    );
  }
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  memorySubscriptions.delete(endpoint);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  }
}

async function listSubscriptions(
  target: PushRole | "all"
): Promise<StoredPushSubscription[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const query = supabase
      .from("push_subscriptions")
      .select("endpoint, p256dh, auth, role");
    const { data, error } =
      target === "all" ? await query : await query.eq("role", target);

    if (!error && data) {
      return data.map((row) => ({
        endpoint: row.endpoint as string,
        p256dh: row.p256dh as string,
        auth: row.auth as string,
        role: row.role === "admin" ? "admin" : "customer",
      }));
    }
  }

  const mem = Array.from(memorySubscriptions.values());
  return target === "all" ? mem : mem.filter((s) => s.role === target);
}

export async function sendWebPushToRole(
  target: PushRole | "all",
  payload: {
    title: string;
    body: string;
    url?: string;
    tag?: string;
    icon?: string;
  }
): Promise<{ sent: number; failed: number }> {
  if (!ensureVapidConfigured()) {
    return { sent: 0, failed: 0 };
  }

  const subs = await listSubscriptions(target);
  if (subs.length === 0) {
    return { sent: 0, failed: 0 };
  }

  const serialized = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url ?? "/",
    tag: payload.tag ?? "rose-data-alert",
    icon: payload.icon ?? "/rose-storefront-app-logo.jpg",
  });

  let sent = 0;
  let failed = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          serialized
        );
        sent += 1;
      } catch (err) {
        failed += 1;
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          await removePushSubscription(sub.endpoint);
        }
      }
    })
  );

  return { sent, failed };
}
