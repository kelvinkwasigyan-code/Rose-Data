import { getSupabaseAdmin } from "./supabase";

const memoryLimits = new Map<string, { count: number; resetAt: number }>();

export async function isRateLimited(
  key: string,
  maxAttempts: number
): Promise<boolean> {
  const now = Date.now();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data, error } = await supabase
      .from("rate_limits")
      .select("count, reset_at")
      .eq("key", key)
      .maybeSingle();

    if (!error && data) {
      const resetAtMs = new Date(data.reset_at as string).getTime();
      if (now < resetAtMs && Number(data.count) >= maxAttempts) {
        return true;
      }
      return false;
    }
  }

  const record = memoryLimits.get(key);
  return Boolean(record && now < record.resetAt && record.count >= maxAttempts);
}

export async function recordFailedAttempt(
  key: string,
  windowMs: number
): Promise<void> {
  const now = Date.now();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data, error } = await supabase
      .from("rate_limits")
      .select("count, reset_at")
      .eq("key", key)
      .maybeSingle();

    if (!error) {
      const existingReset = data
        ? new Date(data.reset_at as string).getTime()
        : 0;
      const nextCount =
        data && now < existingReset ? Number(data.count) + 1 : 1;
      const nextReset =
        data && now < existingReset
          ? new Date(existingReset).toISOString()
          : new Date(now + windowMs).toISOString();

      await supabase.from("rate_limits").upsert(
        {
          key,
          count: nextCount,
          reset_at: nextReset,
        },
        { onConflict: "key" }
      );
      return;
    }
  }

  const current = memoryLimits.get(key);
  if (current && now < current.resetAt) {
    memoryLimits.set(key, {
      count: current.count + 1,
      resetAt: current.resetAt,
    });
  } else {
    memoryLimits.set(key, { count: 1, resetAt: now + windowMs });
  }
}

export async function clearRateLimit(key: string): Promise<void> {
  memoryLimits.delete(key);
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("rate_limits").delete().eq("key", key);
  }
}
