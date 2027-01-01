import { NextResponse } from "next/server";
import { getAdminSession, isPricingUnlocked } from "@/lib/admin-auth";
import {
  deleteAdminBundle,
  getAdminBundles,
  recordAuditLog,
  syncBundleBaseCosts,
  upsertAdminBundle,
} from "@/lib/admin-store";
import type { AdminBundle } from "@/lib/admin-types";

export async function GET() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const bundles = await getAdminBundles();
  return NextResponse.json(
    { bundles },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!(await isPricingUnlocked())) {
    return NextResponse.json(
      { error: "Pricing editor is locked. Confirm admin password to edit." },
      { status: 423 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as Partial<AdminBundle>;
  if (!body.network || !body.volume || !body.priceGhs) {
    return NextResponse.json(
      { error: "network, volume, and priceGhs are required." },
      { status: 400 }
    );
  }

  const id =
    body.id?.trim() ||
    `${body.network.toLowerCase()}-${body.volume
      .toLowerCase()
      .replace(/\s+/g, "")}-${Date.now()}`;

  const bundle: AdminBundle = {
    id,
    network: body.network,
    volume: body.volume.trim(),
    wholesaleCostGhs: Number(body.wholesaleCostGhs ?? 0),
    priceGhs: Number(body.priceGhs),
    validity: body.validity?.trim() || "Non-Expiry",
    tagline: body.tagline?.trim() || "Instant data bundle",
    inStock: body.inStock !== false,
    popular: Boolean(body.popular),
  };

  await upsertAdminBundle(bundle);
  await recordAuditLog(
    session.actorEmail,
    "bundle_save",
    bundle.id,
    `Saved ${bundle.network} ${bundle.volume} at GHS ${bundle.priceGhs.toFixed(2)} (wholesale GHS ${bundle.wholesaleCostGhs.toFixed(2)})`
  );

  return NextResponse.json({ bundle });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!(await isPricingUnlocked())) {
    return NextResponse.json(
      { error: "Pricing editor is locked. Confirm admin password to edit." },
      { status: 423 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as Partial<AdminBundle> & {
    id?: string;
  };
  if (!body.id) {
    return NextResponse.json({ error: "id is required." }, { status: 400 });
  }

  const bundles = await getAdminBundles();
  const targetId = body.id.trim().toUpperCase();
  const existing = bundles.find((b) => b.id.trim().toUpperCase() === targetId);
  if (!existing) {
    return NextResponse.json({ error: "Bundle not found." }, { status: 404 });
  }

  const updated: AdminBundle = {
    ...existing,
    ...body,
    wholesaleCostGhs: existing.wholesaleCostGhs,
    priceGhs: Number(body.priceGhs ?? existing.priceGhs),
  };

  await upsertAdminBundle(updated);
  await recordAuditLog(
    session.actorEmail,
    "bundle_update",
    updated.id,
    `Updated ${updated.network} ${updated.volume} (In Stock: ${updated.inStock}, Price: GHS ${updated.priceGhs.toFixed(2)})`
  );

  return NextResponse.json({ bundle: updated });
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

  await deleteAdminBundle(id);
  await recordAuditLog(
    session.actorEmail,
    "bundle_delete",
    id,
    `Deactivated bundle ${id}`
  );

  return NextResponse.json({ ok: true });
}

export async function PUT() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const result = await syncBundleBaseCosts();
  await recordAuditLog(
    session.actorEmail,
    "bundle_sync_costs",
    "Bundle Server",
    result.fromProvider
      ? `Synced wholesale base costs for ${result.synced} bundles`
      : "Bundle Server API key not configured; kept local base costs"
  );

  return NextResponse.json(result);
}