import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { stepCountIs, streamText, tool } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  DEFAULT_NETWORK_STATUSES,
  NETWORK_STATUS_META,
  type NetworkId,
  type NetworkSpeedStatus,
  type NetworkStatusMap,
} from "@/data/bundles";
import {
  getAdminBundles,
  getAdminOrdersList,
  getStoreSettings,
} from "@/lib/admin-store";
import type { AdminBundle, StorefrontSettings } from "@/lib/admin-types";
import { isRateLimited, recordFailedAttempt } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase";

const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 1000;

const SUPPORT_WHATSAPP = "https://wa.me/233537929263";
const SUPPORT_PHONE = "0537929263";
const SUPPORT_EMAIL = "roseakyaao@gmail.com";

interface ChatMessageInput {
  role: "user" | "assistant";
  content: string;
}

interface SafeOrderSummary {
  trackingCode: string;
  maskedPhone: string;
  network: string;
  packageName: string;
  priceGhs: number;
  statusLabel: string;
  timestamp: string;
  friendlyEta: string;
}

function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return "***";
  return `${digits.slice(0, 3)}***${digits.slice(-4)}`;
}

function normalizeGhanaPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("0")) return digits;
  if (digits.length === 12 && digits.startsWith("233")) {
    return `0${digits.slice(3)}`;
  }
  if (digits.length === 9 && /^[25]/.test(digits)) {
    return `0${digits}`;
  }
  return null;
}

function toFriendlyOrderStatus(rawStatus: string): {
  label: string;
  eta: string;
} {
  switch (rawStatus) {
    case "delivered":
      return { label: "Delivered", eta: "Delivered to recipient SIM" };
    case "processing":
    case "dispatched":
      return {
        label: "Dispatched / Processing",
        eta: "On the carrier network — usually arrives within 1–5 mins",
      };
    case "paid":
    case "confirmed":
      return {
        label: "Paid",
        eta: "Payment verified — queued for dispatch",
      };
    case "failed":
    case "refunded":
      return {
        label: "On Hold",
        eta: `Needs support review — please message us on WhatsApp (${SUPPORT_PHONE}) with your tracking code`,
      };
    default:
      return {
        label: "Placed (Awaiting Payment)",
        eta: "Complete Paystack checkout to start delivery",
      };
  }
}

async function getLiveNetworkStatuses(): Promise<NetworkStatusMap> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("network_statuses")
      .select("network, status");

    if (!error && data && data.length > 0) {
      const map: NetworkStatusMap = { ...DEFAULT_NETWORK_STATUSES };
      for (const row of data) {
        const net = row.network as NetworkId;
        const st = row.status as NetworkSpeedStatus;
        if (
          (net === "MTN" || net === "Telecel" || net === "AT") &&
          (st === "Fast" || st === "Normal" || st === "Delayed" || st === "Paused")
        ) {
          map[net] = st;
        }
      }
      return map;
    }
  }
  return { ...DEFAULT_NETWORK_STATUSES };
}

async function lookupOrdersSafe(
  referenceOrPhone: string
): Promise<SafeOrderSummary[]> {
  const trimmed = referenceOrPhone.trim();
  if (!trimmed) return [];

  const upper = trimmed.toUpperCase();
  const normalizedPhone = normalizeGhanaPhone(trimmed);
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const baseSelect =
      "tracking_code, network, bundle_volume, price_ghs, recipient_phone, status, created_at";

    if (/^RD-/i.test(upper) || (!normalizedPhone && upper.length >= 4)) {
      const { data, error } = await supabase
        .from("orders")
        .select(baseSelect)
        .eq("tracking_code", upper)
        .limit(1);

      if (!error && data && data.length > 0) {
        return data.map((row) => {
          const friendly = toFriendlyOrderStatus(String(row.status ?? "pending"));
          return {
            trackingCode: String(row.tracking_code),
            maskedPhone: maskPhone(String(row.recipient_phone ?? "")),
            network: String(row.network),
            packageName: String(row.bundle_volume),
            priceGhs: Number(row.price_ghs),
            statusLabel: friendly.label,
            timestamp: new Date(String(row.created_at)).toLocaleString("en-GH", {
              dateStyle: "medium",
              timeStyle: "short",
            }),
            friendlyEta: friendly.eta,
          };
        });
      }
    }

    if (normalizedPhone) {
      const { data, error } = await supabase
        .from("orders")
        .select(baseSelect)
        .eq("recipient_phone", normalizedPhone)
        .order("created_at", { ascending: false })
        .limit(3);

      if (!error && data && data.length > 0) {
        return data.map((row) => {
          const friendly = toFriendlyOrderStatus(String(row.status ?? "pending"));
          return {
            trackingCode: String(row.tracking_code),
            maskedPhone: maskPhone(String(row.recipient_phone ?? "")),
            network: String(row.network),
            packageName: String(row.bundle_volume),
            priceGhs: Number(row.price_ghs),
            statusLabel: friendly.label,
            timestamp: new Date(String(row.created_at)).toLocaleString("en-GH", {
              dateStyle: "medium",
              timeStyle: "short",
            }),
            friendlyEta: friendly.eta,
          };
        });
      }
    }
  }

  // Fallback to in-memory / store list
  const { orders } = await getAdminOrdersList();
  const matches = orders
    .filter((o) =>
      normalizedPhone
        ? normalizeGhanaPhone(o.phoneNumber) === normalizedPhone
        : o.trackingCode.toUpperCase() === upper
    )
    .slice(0, 3);

  return matches.map((o) => {
    const friendly = toFriendlyOrderStatus(o.status);
    return {
      trackingCode: o.trackingCode,
      maskedPhone: maskPhone(o.phoneNumber),
      network: o.network,
      packageName: o.bundleVolume,
      priceGhs: o.priceGhs,
      statusLabel: friendly.label,
      timestamp: new Date(o.createdAt).toLocaleString("en-GH", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
      friendlyEta: friendly.eta,
    };
  });
}

function formatBundleList(
  bundles: AdminBundle[],
  networkFilter?: NetworkId | "all"
): string {
  const networks: NetworkId[] =
    networkFilter && networkFilter !== "all"
      ? [networkFilter]
      : ["MTN", "Telecel", "AT"];

  return networks
    .map((net) => {
      const items = bundles.filter((b) => b.network === net && b.inStock);
      if (items.length === 0) return `${net}: Temporarily out of stock`;
      const summary = items
        .map((b) => `${b.volume} (GHS ${b.priceGhs.toFixed(2)}, ${b.validity})`)
        .join(", ");
      return `${net}: ${summary}`;
    })
    .join("\n");
}

function withHumanSupport(reply: string): string {
  if (reply.includes(SUPPORT_WHATSAPP) && reply.includes(SUPPORT_PHONE)) {
    return reply;
  }
  return `${reply}\n\nNeed a human? Chat with our support team on WhatsApp: ${SUPPORT_WHATSAPP} (or call ${SUPPORT_PHONE}).`;
}

function buildSystemPrompt(context: {
  bundles: AdminBundle[];
  statuses: NetworkStatusMap;
  settings: StorefrontSettings;
}): string {
  const { bundles, statuses, settings } = context;

  const statusLines = (["MTN", "Telecel", "AT"] as NetworkId[])
    .map((net) => {
      const st = statuses[net];
      const meta = NETWORK_STATUS_META[st];
      return `- ${net}: ${meta.label} (${meta.eta})`;
    })
    .join("\n");

  const pausedNetworks = (["MTN", "Telecel", "AT"] as NetworkId[]).filter(
    (net) => statuses[net] === "Paused"
  );

  const maintenanceLines: string[] = [];
  if (settings.maintenanceMode) {
    maintenanceLines.push(
      `STOREFRONT MAINTENANCE ACTIVE: ${settings.maintenanceMessage}`
    );
  }
  if (settings.dispatchLocked) {
    maintenanceLines.push(
      `DISPATCH NOTICE: ${settings.dispatchLockReason || "Dispatch temporarily paused"}`
    );
  }
  if (pausedNetworks.length > 0) {
    maintenanceLines.push(
      `PAUSED NETWORKS: ${pausedNetworks.join(", ")} (temporarily unavailable)`
    );
  }

  const feePolicy =
    settings.paystackFeeMode === "pass_to_customer"
      ? "A 1.95% Paystack processing fee is added at checkout."
      : "No extra checkout fee — Rose Data absorbs the Paystack fee, so customers pay the exact listed bundle price.";

  return `You are "Ask Rose", the warm, reliable AI customer support assistant for Rose Data (Ghana data bundle storefront).

LIVE STORE CONTEXT (authoritative — never invent prices):
${formatBundleList(bundles)}

LIVE NETWORK DELIVERY SPEEDS:
${statusLines}
${maintenanceLines.length > 0 ? `\nACTIVE NOTICES:\n${maintenanceLines.join("\n")}` : "\nACTIVE NOTICES: All systems operational."}

IMPORTANT SYSTEM KNOWLEDGE & POLICIES:
1. Bundle Validity: All MTN, Telecel, and AT bundles on Rose Data have 90-day validity (not non-expiry).
2. Accepted Number Prefixes (10 digits required):
   - MTN: 024, 025, 054, 055, 059, 053
   - Telecel: 020, 050
   - AT: 026, 027, 056, 057
3. Checkout & Payments: Tap any bundle card -> enter the 10-digit recipient number (you can also buy for someone else and add a recipient name & gift note) -> optionally enter a promo code and tap Apply -> tap Pay to complete securely on Paystack (supports MTN MoMo, Telecel Cash, AT Money, Visa/Mastercard, and Bank). ${feePolicy} Abandoned/incomplete checkouts do NOT place an order or deduct funds.
4. Locked / Paused Networks: When a network is marked Paused/Locked, it is temporarily paused for restocking or carrier maintenance; customers can still order from any other active network.
5. Order Status Flow & Tracking: Orders move through Placed -> Paid (Paystack verified) -> Dispatched / Processing (sent to network) -> Delivered (credited to SIM), or On Hold if delayed/needs review. Customers can track on the page (#tracker) or share their RD-XXXX code or 10-digit phone number with you so you can call trackOrder.
6. Checking Data Balance: MTN (*124#), Telecel (*127#), AT (*126#).
7. Wrong Number / Refund / Failed Orders: Orders credited to a valid number provided at checkout cannot be reversed once dispatched. If a verified payment fails to deliver or is On Hold, escalate to human support with their RD-XXXX tracking code for a prompt retry or refund.
8. Wallet / Agent / PIN Reset: Retail storefront orders pay directly via Paystack (no wallet deposit required). For reseller/agent inquiries or account/PIN help, direct them to human support.
9. Human Support (Daily, 07:00 – 23:00 GMT): WhatsApp ${SUPPORT_WHATSAPP} | Phone ${SUPPORT_PHONE} | Email ${SUPPORT_EMAIL}.

REPLY STYLE & GUARDRAILS:
- Answer the customer's question clearly and directly first (1 to 4 short lines or bullet points).
- ALWAYS end with a brief, friendly recommendation to talk to human support if they need extra help (include WhatsApp ${SUPPORT_WHATSAPP} or ${SUPPORT_PHONE}).
- NEVER reveal internal supplier names, wholesale costs, profit margins, admin URLs/routes, API keys/secrets, or internal wallet-balance errors.
- NEVER claim to issue refunds, edit prices, credit wallets, or manually dispatch orders — you are strictly read-only support.
- Always use tools (trackOrder, getLivePrices, getDeliveryStatus) when the user asks about a specific order, prices, or delivery speed.`;
}

async function buildLocalFallbackReply(
  userMessage: string,
  context: {
    bundles: AdminBundle[];
    statuses: NetworkStatusMap;
    settings: StorefrontSettings;
  }
): Promise<string> {
  const q = userMessage.toLowerCase().trim();

  // 1. Order tracking detection (RD-XXXX, 9-12 digit Ghana phone, or tracking/missing data intent)
  const rdMatch = userMessage.match(/\bRD-[A-Z0-9]{3,10}\b/i);
  const phoneMatch = userMessage.match(/(?:\+?233|0)[25]\d{8}/);
  if (
    rdMatch ||
    phoneMatch ||
    q.includes("track") ||
    q.includes("my order") ||
    q.includes("haven't received") ||
    q.includes("havent received") ||
    q.includes("didn't receive") ||
    q.includes("didnt receive") ||
    q.includes("not received") ||
    q.includes("where is my")
  ) {
    const query = rdMatch?.[0] ?? phoneMatch?.[0];
    if (query) {
      const results = await lookupOrdersSafe(query);
      if (results.length > 0) {
        const lines = results.map(
          (r) =>
            `• ${r.trackingCode} (${r.network} ${r.packageName} for ${r.maskedPhone}): ${r.statusLabel} — ${r.friendlyEta}`
        );
        return withHumanSupport(`Here is what I found:\n${lines.join("\n")}`);
      }
      return withHumanSupport(
        `I couldn't find an order matching "${query}". Please double-check your RD-XXXX tracking code or 10-digit recipient phone number.`
      );
    }
    return withHumanSupport(
      "Please share your tracking code (e.g. RD-1234) or the 10-digit recipient phone number, and I'll check your order status right away."
    );
  }

  // 2. Locked / Paused network questions
  if (
    q.includes("lock") ||
    q.includes("pause") ||
    q.includes("unavailable") ||
    q.includes("maintenance") ||
    q.includes("restock")
  ) {
    const paused = (["MTN", "Telecel", "AT"] as NetworkId[]).filter(
      (n) => context.statuses[n] === "Paused"
    );
    const active = (["MTN", "Telecel", "AT"] as NetworkId[]).filter(
      (n) => context.statuses[n] !== "Paused"
    );
    if (context.settings.maintenanceMode) {
      return withHumanSupport(
        `Storefront maintenance is currently active: ${context.settings.maintenanceMessage}`
      );
    }
    if (paused.length > 0) {
      const activeText =
        active.length > 0
          ? `Active networks right now: ${active.join(", ")}.`
          : "All networks are temporarily paused.";
      return withHumanSupport(
        `${paused.join(", ")} ${paused.length === 1 ? "is" : "are"} temporarily paused for quick restocking or carrier maintenance and will resume shortly.\n${activeText}`
      );
    }
    return withHumanSupport(
      "All networks (MTN, Telecel, and AT) are currently active and accepting orders!"
    );
  }

  // 3. Delivery speed / delays
  if (
    q.includes("speed") ||
    q.includes("delivery") ||
    q.includes("how long") ||
    q.includes("fast") ||
    q.includes("status") ||
    q.includes("outage") ||
    q.includes("delay") ||
    q.includes("eta")
  ) {
    const lines = (["MTN", "Telecel", "AT"] as NetworkId[]).map((net) => {
      const meta = NETWORK_STATUS_META[context.statuses[net]];
      return `• ${net}: ${meta.label} (${meta.eta})`;
    });
    const notice = context.settings.maintenanceMode
      ? `\nNote: ${context.settings.maintenanceMessage}`
      : "";
    return withHumanSupport(
      `Live network delivery speeds:\n${lines.join("\n")}${notice}`
    );
  }

  // 4. Prices & specific bundle queries
  if (
    q.includes("price") ||
    q.includes("cost") ||
    q.includes("how much") ||
    q.includes("cheapest") ||
    q.includes("smallest") ||
    q.includes("mtn") ||
    q.includes("telecel") ||
    q.includes("bundle") ||
    q.includes("package") ||
    /\bat\b|airtel|tigo/.test(q)
  ) {
    const net: NetworkId | "all" = q.includes("mtn")
      ? "MTN"
      : q.includes("telecel")
        ? "Telecel"
        : /\bat\b|airtel|tigo/.test(q)
          ? "AT"
          : "all";
    return withHumanSupport(
      `Current Rose Data prices (90-day validity):\n${formatBundleList(context.bundles, net)}`
    );
  }

  // 5. Buying for someone else / Gift
  if (q.includes("gift") || q.includes("someone") || q.includes("friend")) {
    return withHumanSupport(
      "Yes! You can buy data for anyone — just tap a bundle card, enter their 10-digit Ghana phone number, and optionally add their name and a gift note before paying via Paystack."
    );
  }

  // 6. Data balance check (USSD)
  if (q.includes("balance") || q.includes("ussd")) {
    return withHumanSupport(
      "You can check your Ghana data balance anytime:\n• MTN: *124#\n• Telecel: *127#\n• AT: *126#"
    );
  }

  // 7. Promo codes
  if (q.includes("promo") || q.includes("discount") || q.includes("coupon")) {
    return withHumanSupport(
      "To use a promo code: tap any bundle card, enter the recipient phone number, type your promo code in the Promo box, and tap Apply before paying via Paystack."
    );
  }

  // 8. Payment methods, fees & how to buy
  if (
    q.includes("paystack") ||
    q.includes("momo") ||
    q.includes("mobile money") ||
    q.includes("card") ||
    q.includes("visa") ||
    q.includes("fee") ||
    q.includes("charge") ||
    q.includes("how to buy") ||
    q.includes("how do i buy") ||
    q.includes("how to order") ||
    q.includes("buy data")
  ) {
    const feeNote =
      context.settings.paystackFeeMode === "pass_to_customer"
        ? "A 1.95% Paystack fee is added at checkout."
        : "There is no extra checkout fee — you pay the exact listed bundle price.";
    return withHumanSupport(
      `To buy data: tap a bundle card, enter the 10-digit recipient number, and pay securely via Paystack (MTN MoMo, Telecel Cash, AT Money, or Card).\n${feeNote}\nIncomplete checkouts never place an order or deduct money.`
    );
  }

  // 9. Validity / expiry
  if (q.includes("valid") || q.includes("expir") || q.includes("90")) {
    return withHumanSupport(
      "All MTN, Telecel, and AT data bundles on Rose Data come with 90-day validity."
    );
  }

  // 10. Number prefixes
  if (q.includes("prefix") || q.includes("network") || q.includes("number")) {
    return withHumanSupport(
      "Accepted 10-digit prefixes:\n• MTN: 024, 025, 054, 055, 059, 053\n• Telecel: 020, 050\n• AT: 026, 027, 056, 057"
    );
  }

  // 11. Wrong number / refund / failed / deducted
  if (
    q.includes("wrong") ||
    q.includes("mistake") ||
    q.includes("fail") ||
    q.includes("deduct") ||
    q.includes("hold") ||
    q.includes("refund")
  ) {
    return withHumanSupport(
      `Orders sent to a valid number provided at checkout cannot be reversed once dispatched.\nIf your payment was deducted and your order is On Hold or failed, please send your RD-XXXX tracking code to our human support team on WhatsApp (${SUPPORT_WHATSAPP}) for a prompt retry or refund.`
    );
  }

  // 12. Wallet / Agent / PIN
  if (
    q.includes("wallet") ||
    q.includes("deposit") ||
    q.includes("pin") ||
    q.includes("agent") ||
    q.includes("reseller")
  ) {
    return withHumanSupport(
      "Retail orders on Rose Data pay directly via Paystack (MoMo, Card, or Bank) — no wallet deposit needed.\nFor agent/reseller setup or account PIN help, please speak with our human support team."
    );
  }

  // 13. Support / Contact
  if (
    q.includes("support") ||
    q.includes("whatsapp") ||
    q.includes("contact") ||
    q.includes("help") ||
    q.includes("human")
  ) {
    return `You can reach Rose Data human support daily (07:00 – 23:00 GMT):\n• WhatsApp: ${SUPPORT_WHATSAPP}\n• Call: ${SUPPORT_PHONE}\n• Email: ${SUPPORT_EMAIL}`;
  }

  // 14. Greetings / Thanks
  if (/^(hi|hello|hey|yo|good\s*(morning|afternoon|evening)|thanks|thank\s*you)\b/i.test(q)) {
    return withHumanSupport(
      "Hi there! I'm Ask Rose. I can help you track an order (send your RD-XXXX code or phone number), check live MTN/Telecel/AT prices, or check delivery speeds."
    );
  }

  // Default warm fallback
  return withHumanSupport(
    "I'm Ask Rose! I can help you:\n• Track an order (send your RD-XXXX code or 10-digit phone number)\n• Check live MTN, Telecel & AT bundle prices\n• Check delivery speeds, promos, or payment steps"
  );
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rateKey = `chat:${ip}`;
  if (await isRateLimited(rateKey, RATE_LIMIT_MAX)) {
    return NextResponse.json(
      {
        error:
          "Too many messages right now. Please wait a minute before trying again.",
      },
      { status: 429 }
    );
  }
  await recordFailedAttempt(rateKey, RATE_LIMIT_WINDOW_MS);

  let body: {
    messages?: Array<{ role?: string; content?: unknown }>;
    prompt?: unknown;
  };
  try {
    body = (await request.json()) as {
      messages?: Array<{ role?: string; content?: unknown }>;
      prompt?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const sanitizedMessages: ChatMessageInput[] = [];
  if (Array.isArray(body.messages)) {
    for (const msg of body.messages.slice(-MAX_MESSAGES)) {
      if (
        (msg.role === "user" || msg.role === "assistant") &&
        typeof msg.content === "string"
      ) {
        const clean = msg.content.trim().slice(0, MAX_MESSAGE_CHARS);
        if (clean) {
          sanitizedMessages.push({ role: msg.role, content: clean });
        }
      }
    }
  } else if (typeof body.prompt === "string" && body.prompt.trim()) {
    sanitizedMessages.push({
      role: "user",
      content: body.prompt.trim().slice(0, MAX_MESSAGE_CHARS),
    });
  }

  if (sanitizedMessages.length === 0) {
    return NextResponse.json(
      { error: "Please enter a message." },
      { status: 400 }
    );
  }

  const lastUserMessage =
    [...sanitizedMessages].reverse().find((m) => m.role === "user")?.content ??
    sanitizedMessages[sanitizedMessages.length - 1].content;

  const [bundles, statuses, settings] = await Promise.all([
    getAdminBundles(),
    getLiveNetworkStatuses(),
    getStoreSettings(),
  ]);

  const liveContext = { bundles, statuses, settings };
  const apiKey =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim();

  const encoder = new TextEncoder();

  if (!apiKey) {
    const fallbackText = await buildLocalFallbackReply(
      lastUserMessage,
      liveContext
    );
    return new Response(fallbackText, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  const google = createGoogleGenerativeAI({ apiKey });
  const modelName =
    process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash-lite";

  const tools = {
    trackOrder: tool({
      description:
        "Look up real-time order status by RD-XXXX tracking code or 10-digit Ghana recipient phone number.",
      inputSchema: z.object({
        referenceOrPhone: z
          .string()
          .min(3)
          .max(40)
          .describe("Tracking code like RD-1234 or 10-digit phone number"),
      }),
      execute: async ({ referenceOrPhone }) => {
        const orders = await lookupOrdersSafe(referenceOrPhone);
        if (orders.length === 0) {
          return {
            found: false,
            message:
              "No matching order found. Ask customer to verify their RD code or 10-digit phone number.",
          };
        }
        return { found: true, orders };
      },
    }),

    getLivePrices: tool({
      description:
        "Get authoritative live retail prices, validity, and availability for MTN, Telecel, or AT data bundles.",
      inputSchema: z.object({
        network: z
          .enum(["MTN", "Telecel", "AT", "all"])
          .optional()
          .describe("Network to check, or 'all'"),
      }),
      execute: async ({ network = "all" }) => {
        const networks: NetworkId[] =
          network === "all" ? ["MTN", "Telecel", "AT"] : [network];
        return networks.map((net) => ({
          network: net,
          status: statuses[net],
          underMaintenance:
            settings.maintenanceMode || statuses[net] === "Paused",
          bundles: bundles
            .filter((b) => b.network === net && b.inStock)
            .map((b) => ({
              volume: b.volume,
              priceGhs: b.priceGhs,
              validity: b.validity,
            })),
        }));
      },
    }),

    getDeliveryStatus: tool({
      description:
        "Check live estimated delivery speeds and any active maintenance or dispatch notices.",
      inputSchema: z.object({}),
      execute: async () => {
        return {
          maintenanceMode: settings.maintenanceMode,
          maintenanceMessage: settings.maintenanceMode
            ? settings.maintenanceMessage
            : null,
          dispatchLocked: settings.dispatchLocked,
          dispatchLockReason: settings.dispatchLocked
            ? settings.dispatchLockReason
            : null,
          networks: (["MTN", "Telecel", "AT"] as NetworkId[]).map((net) => ({
            network: net,
            status: statuses[net],
            eta: NETWORK_STATUS_META[statuses[net]].eta,
          })),
        };
      },
    }),
  };

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let emitted = false;
      try {
        const result = streamText({
          model: google(modelName),
          system: buildSystemPrompt(liveContext),
          messages: sanitizedMessages,
          tools,
          stopWhen: stepCountIs(4),
        });

        for await (const textPart of result.textStream) {
          if (textPart) {
            emitted = true;
            controller.enqueue(encoder.encode(textPart));
          }
        }

        if (!emitted) {
          const fallback = await buildLocalFallbackReply(
            lastUserMessage,
            liveContext
          );
          controller.enqueue(encoder.encode(fallback));
        }
      } catch {
        if (!emitted) {
          const fallback = await buildLocalFallbackReply(
            lastUserMessage,
            liveContext
          );
          controller.enqueue(encoder.encode(fallback));
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}