import { NextResponse } from "next/server";
import { validatePromoCode } from "@/lib/admin-store";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    code?: string;
    priceGhs?: number;
  };

  const code = body.code?.trim() ?? "";
  const priceGhs = Number(body.priceGhs ?? 0);
  if (!code || !Number.isFinite(priceGhs) || priceGhs <= 0) {
    return NextResponse.json(
      { valid: false, error: "Valid promo code and bundle price are required." },
      { status: 400 }
    );
  }

  const result = await validatePromoCode(code, priceGhs);
  if (!result.valid || !result.promo) {
    return NextResponse.json(
      { valid: false, error: result.error ?? "Invalid promo code." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    valid: true,
    code: result.promo.code,
    discountType: result.promo.discountType,
    discountValue: result.promo.discountValue,
    discountGhs: result.discountGhs,
    finalPriceGhs: result.finalPriceGhs,
  });
}
