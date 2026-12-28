import { NextResponse } from "next/server";
import {
  DEFAULT_NETWORK_STATUSES,
  type NetworkId,
  type NetworkSpeedStatus,
  type NetworkStatusMap,
} from "@/data/bundles";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  fetchAvailableBundles,
  isBundleServerConfigured,
} from "@/lib/bundle-server";
import { getSupabaseAdmin } from "@/lib/supabase";

const VALID_NETWORKS: NetworkId[] = ["MTN", "Telecel", "AT"];
const VALID_STATUSES: NetworkSpeedStatus[] = ["Fast", "Normal", "Delayed", "Paused"];

let memoryStatuses: NetworkStatusMap | null = null;

export async function GET() {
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
        if (VALID_NETWORKS.includes(net) && VALID_STATUSES.includes(st)) {
          map[net] = st;
        }
      }
      return NextResponse.json({ statuses: map, source: "database" });
    }
  }

  if (memoryStatuses) {
    return NextResponse.json({ statuses: memoryStatuses, source: "memory" });
  }

  if (isBundleServerConfigured()) {
    const liveBundles = await fetchAvailableBundles();
    if (liveBundles && liveBundles.length > 0) {
      const counts: Record<NetworkId, number> = { MTN: 0, Telecel: 0, AT: 0 };
      for (const b of liveBundles) {
        counts[b.network] = (counts[b.network] ?? 0) + 1;
      }
      const derived: NetworkStatusMap = {
        MTN: counts.MTN > 0 ? "Fast" : "Paused",
        Telecel: counts.Telecel > 0 ? "Fast" : "Paused",
        AT: counts.AT > 0 ? "Fast" : "Paused",
      };
      return NextResponse.json({
        statuses: derived,
        source: "bundleserver",
      });
    }
  }

  return NextResponse.json({
    statuses: DEFAULT_NETWORK_STATUSES,
    source: "preview",
  });
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: { network?: string; status?: string };
  try {
    body = (await request.json()) as { network?: string; status?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const network = body.network as NetworkId;
  const status = body.status as NetworkSpeedStatus;

  if (!VALID_NETWORKS.includes(network) || !VALID_STATUSES.includes(status)) {
    return NextResponse.json(
      { error: "Invalid network or status." },
      { status: 400 }
    );
  }

  memoryStatuses = {
    ...(memoryStatuses ?? DEFAULT_NETWORK_STATUSES),
    [network]: status,
  };

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from("network_statuses")
      .upsert(
        {
          network,
          status,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "network" }
      );
  }

  return NextResponse.json({ ok: true, network, status });
}