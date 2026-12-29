import { NextResponse } from "next/server";
import {
  DEFAULT_NETWORK_STATUSES,
  type NetworkId,
  type NetworkSpeedStatus,
  type NetworkStatusMap,
} from "@/data/bundles";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getStoreSettings,
  recordAuditLog,
  saveStoreSettings,
} from "@/lib/admin-store";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  const settings = await getStoreSettings();
  let networkStatuses: NetworkStatusMap = { ...DEFAULT_NETWORK_STATUSES };

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("network_statuses")
      .select("network, status");
    if (data && data.length > 0) {
      const next = { ...DEFAULT_NETWORK_STATUSES };
      for (const row of data) {
        next[row.network as NetworkId] = row.status as NetworkSpeedStatus;
      }
      networkStatuses = next;
    }
  }

  return NextResponse.json({
    marqueeText: settings.marqueeText,
    marqueeEnabled: settings.marqueeEnabled,
    maintenanceMode: settings.maintenanceMode,
    maintenanceMessage: settings.maintenanceMessage,
    paystackFeeMode: settings.paystackFeeMode,
    networkStatuses,
  });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    marqueeText?: string;
    marqueeEnabled?: boolean;
    maintenanceMode?: boolean;
    maintenanceMessage?: string;
  };

  const updated = await saveStoreSettings({
    ...(body.marqueeText !== undefined ? { marqueeText: body.marqueeText } : {}),
    ...(body.marqueeEnabled !== undefined
      ? { marqueeEnabled: body.marqueeEnabled }
      : {}),
    ...(body.maintenanceMode !== undefined
      ? { maintenanceMode: body.maintenanceMode }
      : {}),
    ...(body.maintenanceMessage !== undefined
      ? { maintenanceMessage: body.maintenanceMessage }
      : {}),
  });

  if (body.maintenanceMode !== undefined) {
    await recordAuditLog(
      session.actorEmail,
      "maintenance_toggle",
      "Storefront",
      `Maintenance mode ${body.maintenanceMode ? "ENABLED" : "DISABLED"}`
    );
  } else {
    await recordAuditLog(
      session.actorEmail,
      "banner_update",
      "Top Marquee",
      `Updated marquee banner (enabled=${updated.marqueeEnabled})`
    );
  }

  return NextResponse.json({ settings: updated });
}