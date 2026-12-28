import { NextResponse } from "next/server";
import { DATA_BUNDLES, type DataBundle, type NetworkId } from "@/data/bundles";
import { getBundleServerCatalog } from "@/lib/bundleserver";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  const providerBundles = await getBundleServerCatalog();
  if (providerBundles && providerBundles.length > 0) {
    return NextResponse.json({
      bundles: providerBundles,
      source: "bundleserver",
    });
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("bundles")
      .select("id, network, volume, price_ghs, validity, tagline, popular")
      .eq("active", true)
      .order("price_ghs", { ascending: true });

    if (!error && data && data.length > 0) {
      const dbBundles: DataBundle[] = data.map((row) => ({
        id: row.id as string,
        network: row.network as NetworkId,
        volume: row.volume as string,
        priceGhs: Number(row.price_ghs),
        validity: row.validity as string,
        tagline: row.tagline as string,
        popular: Boolean(row.popular),
      }));
      return NextResponse.json({
        bundles: dbBundles,
        source: "supabase",
      });
    }
  }

  return NextResponse.json({
    bundles: DATA_BUNDLES,
    source: "mock",
  });
}