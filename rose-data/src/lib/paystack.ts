export function getPaystackSecretKey(): string | null {
  const raw = process.env.PAYSTACK_SECRET_KEY;
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^["']|["']$/g, "").trim();
  if (!cleaned || cleaned === "sk_test_your_paystack_secret_key") {
    return null;
  }
  return cleaned;
}

export function isPaystackTestMode(): boolean {
  const key = getPaystackSecretKey();
  return Boolean(key && key.startsWith("sk_test_"));
}
