import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import {
  DATA_BUNDLES,
  detectGhanaNetwork,
  type DataBundle,
  type NetworkId,
  type OrderRecord,
} from "@/data/bundles";
import {
  fetchAvailableBundles,
  isBundleServerConfigured,
} from "@/lib/bundle-server";
import { getStoreSettings } from "@/lib/admin-store";
import { dispatchBundleOrder } from "@/lib/fulfillment";
import { getSupabaseAdmin } from "@/lib/supabase";

interface CheckoutRequestBody {
  network?: string;
  bundle_id?: string;
  recipient_phone?: string;
  payment_method?: "MoMo" | "Paystack" | "Wallet";
  email?: string;
  recipient_name?: string;
  gift_note?: string;
}

const GHANA_PHONE_REGEX = /^0[235][0-9]{8}$/;

async function findBundle(
  bundleId: string
): Promise<(DataBundle & { wholesaleCostGhs?: number }) | null> {
  const providerCatalog = await fetchAvailableBundles();
  if (providerCatalog) {
    const match = providerCatalog.find(
      (item) => item.id.toUpperCase() === bundleId.toUpperCase()
    );
    if (match) return match;
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("bundles")
      .select(
        "id, network, volume, wholesale_cost_ghs, price_ghs, validity, tagline, popular"
      )
      .eq("id", bundleId)
      .eq("active", true)
      .maybeSingle();

    if (!error && data) {
      return {
        id: data.id as string,
        network: data.network as NetworkId,
        volume: data.volume as string,
        wholesaleCostGhs: Number(data.wholesale_cost_ghs ?? 0),
        priceGhs: Number(data.price_ghs),
        validity: data.validity as string,
        tagline: data.tagline as string,
        popular: Boolean(data.popular),
      };
    }
  }

  return DATA_BUNDLES.find((item) => item.id === bundleId) ?? null;
}

export async function POST(request: Request) {
  const settings = await getStoreSettings();
  if (settings.maintenanceMode) {
    return NextResponse.json(
      { error: settings.maintenanceMessage },
      { status: 503 }
    );
  }
  if (settings.dispatchLocked) {
    return NextResponse.json(
      { error: settings.dispatchLockReason },
      { status: 503 }
    );
  }

  let body: CheckoutRequestBody;
  try {
    body = (await request.json()) as CheckoutRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  if (!body.bundle_id) {
    return NextResponse.json(
      { error: "bundle_id is required." },
      { status: 400 }
    );
  }

  const bundle = await findBundle(body.bundle_id);
  if (!bundle) {
    return NextResponse.json(
      { error: "Selected data bundle was not found." },
      { status: 404 }
    );
  }

  const recipientPhone = (body.recipient_phone ?? "").replace(/\D/g, "");
  if (!GHANA_PHONE_REGEX.test(recipientPhone)) {
    return NextResponse.json(
      { error: "Recipient phone must be a valid 10-digit Ghana number." },
      { status: 400 }
    );
  }

  const detectedNetwork = detectGhanaNetwork(recipientPhone);
  if (detectedNetwork !== bundle.network) {
    return NextResponse.json(
      {
        error: `Phone prefix does not match ${bundle.network}. Detected ${
          detectedNetwork ?? "unknown network"
        }.`,
      },
      { status: 422 }
    );
  }

  const paymentMethod: "MoMo" | "Paystack" | "Wallet" =
    body.payment_method === "MoMo"
      ? "MoMo"
      : body.payment_method === "Wallet"
        ? "Wallet"
        : "Paystack";
  const trackingCode = `RD-${randomInt(3000, 9999)}`;
  const recipientName = body.recipient_name?.trim().slice(0, 60) || undefined;
  const giftNote = body.gift_note?.trim().slice(0, 140) || undefined;

  const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY;
  const isImmediateConfirm = !paystackSecretKey || paymentMethod === "Wallet";

  const order: OrderRecord = {
    trackingCode,
    network: bundle.network,
    bundleVolume: bundle.volume,
    priceGhs: bundle.priceGhs,
    phoneNumber: recipientPhone,
    paymentMethod,
    status: isImmediateConfirm ? "confirmed" : "placed",
    createdAt: "Just now",
    estimatedDelivery: isImmediateConfirm
      ? "Arriving in ~45 seconds"
      : "Awaiting payment confirmation",
    ...(recipientName ? { recipientName } : {}),
    ...(giftNote ? { giftNote } : {}),
  };

  const metadata = {
    network: bundle.network,
    bundle_id: bundle.id,
    recipient_phone: recipientPhone,
    tracking_code: trackingCode,
    ...(recipientName ? { recipient_name: recipientName } : {}),
    ...(giftNote ? { gift_note: giftNote } : {}),
  };

  const supabase = getSupabaseAdmin();
  let paymentReference = trackingCode;

  if (isImmediateConfirm) {
    if (supabase) {
      await supabase.from("orders").insert({
        tracking_code: trackingCode,
        network: bundle.network,
        bundle_id: bundle.id,
        bundle_volume: bundle.volume,
        wholesale_cost_ghs: bundle.wholesaleCostGhs ?? 0,
        price_ghs: bundle.priceGhs,
        recipient_phone: recipientPhone,
        recipient_name: recipientName ?? null,
        gift_note: giftNote ?? null,
        payment_method: paymentMethod,
        payment_reference: paymentReference,
        status: order.status,
        estimated_delivery: order.estimatedDelivery,
      });
    }

    if (isBundleServerConfigured()) {
      const dispatch = await dispatchBundleOrder({
        trackingCode,
        network: bundle.network,
        bundleId: bundle.id,
        volume: bundle.volume,
        recipientPhone,
        customerName: recipientName,
      });
      if (dispatch.dispatched) {
        order.status = "dispatched";
        order.estimatedDelivery = "Dispatched via Bundle Server";
      }
    }

    return NextResponse.json({
      status: "ok",
      mode: supabase ? "database" : "preview",
      tracking_code: trackingCode,
      reference: paymentReference,
      authorization_url: null,
      access_code: null,
      metadata,
      order,
    });
  }

  const origin = new URL(request.url).origin;
  const email =
    body.email && body.email.includes("@")
      ? body.email
      : `${recipientPhone}@rosedata.gh`;
  paymentReference = `${trackingCode}-${Date.now()}`;
  const chargeAmountGhs =
    settings.paystackFeeMode === "pass_to_customer"
      ? Number((bundle.priceGhs / (1 - 0.0195)).toFixed(2))
      : bundle.priceGhs;

  const paystackRes = await fetch(
    "https://api.paystack.co/transaction/initialize",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${paystackSecretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        amount: Math.round(chargeAmountGhs * 100),
        currency: "GHS",
        reference: paymentReference,
        callback_url: `${origin}/?tracking=${encodeURIComponent(trackingCode)}#tracker`,
        channels:
          paymentMethod === "MoMo"
            ? ["mobile_money"]
            : ["card", "mobile_money"],
        metadata,
      }),
    }
  );

  const paystackJson = (await paystackRes.json()) as {
    status?: boolean;
    message?: string;
    data?: {
      authorization_url?: string;
      access_code?: string;
      reference?: string;
    };
  };

  if (
    !paystackRes.ok ||
    !paystackJson.status ||
    !paystackJson.data?.authorization_url
  ) {
    return NextResponse.json(
      {
        error:
          paystackJson.message ||
          "Unable to initialize Paystack transaction right now.",
      },
      { status: 502 }
    );
  }

  if (supabase) {
    await supabase.from("orders").insert({
      tracking_code: trackingCode,
      network: bundle.network,
      bundle_id: bundle.id,
      bundle_volume: bundle.volume,
      wholesale_cost_ghs: bundle.wholesaleCostGhs ?? 0,
      price_ghs: bundle.priceGhs,
      recipient_phone: recipientPhone,
      recipient_name: recipientName ?? null,
      gift_note: giftNote ?? null,
      payment_method: paymentMethod,
      payment_reference: paystackJson.data.reference ?? paymentReference,
      status: "placed",
      estimated_delivery: order.estimatedDelivery,
    });
  }

  return NextResponse.json({
    status: "ok",
    mode: "live",
    tracking_code: trackingCode,
    reference: paystackJson.data.reference ?? paymentReference,
    authorization_url: paystackJson.data.authorization_url,
    access_code: paystackJson.data.access_code ?? null,
    metadata,
    order,
  });
}