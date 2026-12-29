import { NextResponse } from "next/server";
import type { DataBundle } from "@/data/bundles";
import { getAdminBundles } from "@/lib/admin-store";
import { isBundleServerConfigured } from "@/lib/bundle-server";

export async function GET() {
  const adminBundles = await getAdminBundles();
  const bundles: DataBundle[] = adminBundles
    .filter((b) => b.inStock)
    .map((b) => ({
      id: b.id,
      network: b.network,
      volume: b.volume,
      priceGhs: b.priceGhs,
      validity: b.validity,
      tagline: b.tagline,
      popular: b.popular,
    }));

  return NextResponse.json(
    {
      bundles,
      source: isBundleServerConfigured() ? "bundleserver+catalog" : "catalog",
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}