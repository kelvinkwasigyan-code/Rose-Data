import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  createPromoCode,
  deletePromoCode,
  getPromoCodes,
  recordAuditLog,
  togglePromoCode,
} from "@/lib/admin-store";

export async function GET() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const promos = await getPromoCodes();
  return NextResponse.json({ promos });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    code?: string;
    discountType?: "percent" | "flat";
    discountValue?: number;
    expiresAt?: string;
    usageLimit?: number | null;
  };

  if (!body.code?.trim() || !body.discountValue) {
    return NextResponse.json(
      { error: "code and discountValue are required." },
      { status: 400 }
    );
  }

  const promo = await createPromoCode({
    code: body.code.trim().toUpperCase(),
    discountType: body.discountType === "flat" ? "flat" : "percent",
    discountValue: Number(body.discountValue),
    active: true,
    expiresAt: body.expiresAt ?? "",
    usageLimit: body.usageLimit ? Number(body.usageLimit) : null,
  });

  await recordAuditLog(
    session.actorEmail,
    "promo_create",
    promo.code,
    `Created promo ${promo.code} (${promo.discountType === "percent" ? `${promo.discountValue}%` : `GHS ${promo.discountValue}`} off)`
  );

  return NextResponse.json({ promo });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    active?: boolean;
  };
  if (!body.id || typeof body.active !== "boolean") {
    return NextResponse.json(
      { error: "id and active are required." },
      { status: 400 }
    );
  }

  await togglePromoCode(body.id, body.active);
  await recordAuditLog(
    session.actorEmail,
    "promo_toggle",
    body.id,
    `Set promo ${body.id} active=${body.active}`
  );

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id." }, { status: 400 });
  }

  await deletePromoCode(id);
  await recordAuditLog(
    session.actorEmail,
    "promo_delete",
    id,
    `Deleted promo ${id}`
  );

  return NextResponse.json({ ok: true });
}