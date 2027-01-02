import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  clearFailedOrdersRecord,
  deleteAdminOrderRecord,
  getAdminOrdersList,
  recordAuditLog,
  syncInFlightOrdersWithBundleServer,
  updateAdminOrderRecord,
} from "@/lib/admin-store";
import type { AdminOrderStatus } from "@/lib/admin-types";
import { checkBundleServerOrderStatus } from "@/lib/bundle-server";
import { dispatchBundleOrder } from "@/lib/fulfillment";
import { getPaystackSecretKey } from "@/lib/paystack";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim().toLowerCase() ?? "";
  const network = searchParams.get("network") ?? "All";
  const status = searchParams.get("status") ?? "All";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const pageSize = Math.min(50, Math.max(5, Number(searchParams.get("pageSize") ?? 10)));

  const { orders: rawOrders } = await getAdminOrdersList();
  const orders = await syncInFlightOrdersWithBundleServer(rawOrders);

  const filtered = orders.filter((order) => {
    if (network !== "All" && order.network !== network) return false;
    if (status !== "All" && order.status !== status) return false;
    if (from && order.createdAt.slice(0, 10) < from) return false;
    if (to && order.createdAt.slice(0, 10) > to) return false;
    if (!search) return true;
    return (
      order.trackingCode.toLowerCase().includes(search) ||
      order.phoneNumber.includes(search) ||
      order.paystackReference.toLowerCase().includes(search) ||
      (order.recipientName?.toLowerCase().includes(search) ?? false)
    );
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return NextResponse.json(
    {
      orders: paginated,
      allFiltered: filtered,
      total,
      page: safePage,
      totalPages,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    trackingCode?: string;
    action?:
      | "recheck_paystack"
      | "retry_bundle_server"
      | "sync_status"
      | "update_status";
    status?: AdminOrderStatus;
    adminNote?: string;
  };

  const trackingCode = body.trackingCode?.trim().toUpperCase();
  if (!trackingCode || !body.action) {
    return NextResponse.json(
      { error: "trackingCode and action are required." },
      { status: 400 }
    );
  }

  const { orders: rawOrders } = await getAdminOrdersList();
  const orders = await syncInFlightOrdersWithBundleServer(rawOrders);
  const target = orders.find((o) => o.trackingCode === trackingCode);
  if (!target) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (body.action === "recheck_paystack") {
    const secret = getPaystackSecretKey();
    let verifiedStatus: AdminOrderStatus = target.status;

    if (secret && target.paystackReference) {
      try {
        const res = await fetch(
          `https://api.paystack.co/transaction/verify/${encodeURIComponent(target.paystackReference)}`,
          { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" }
        );
        const json = (await res.json()) as { data?: { status?: string } };
        if (json.data?.status === "success" && target.status === "pending") {
          verifiedStatus = "paid";
        }
      } catch {
        // Keep current status on network error
      }
    } else if (target.status === "pending") {
      verifiedStatus = "paid";
    }

    await updateAdminOrderRecord(trackingCode, { status: verifiedStatus });
    await recordAuditLog(
      session.actorEmail,
      "paystack_recheck",
      trackingCode,
      `Re-checked Paystack (${target.paystackReference}) → ${verifiedStatus}`
    );

    return NextResponse.json({ ok: true, status: verifiedStatus });
  }

  if (body.action === "retry_bundle_server") {
    const dispatch = await dispatchBundleOrder({
      trackingCode: target.trackingCode,
      network: target.network,
      bundleId: target.bundleId,
      volume: target.bundleVolume,
      recipientPhone: target.phoneNumber,
      customerName: target.recipientName,
    });

    const nextStatus: AdminOrderStatus = dispatch.dispatched
      ? "processing"
      : "failed";

    await updateAdminOrderRecord(trackingCode, {
      status: nextStatus,
      providerReference: dispatch.providerRef,
      adminNote: body.adminNote ?? target.adminNote,
    });

    await recordAuditLog(
      session.actorEmail,
      "order_retry",
      trackingCode,
      `Retried via Bundle Server → ${nextStatus}${dispatch.providerRef ? ` (${dispatch.providerRef})` : ""}`
    );

    return NextResponse.json({
      ok: dispatch.dispatched,
      providerReference: dispatch.providerRef,
      status: nextStatus,
    });
  }

  if (body.action === "sync_status") {
    const refToCheck = target.providerReference || target.trackingCode;
    const bs = await checkBundleServerOrderStatus(refToCheck);

    let nextStatus: AdminOrderStatus = target.status;
    if (bs.ok && bs.status) {
      if (bs.status === "delivered") nextStatus = "delivered";
      else if (bs.status === "failed") nextStatus = "failed";
      else if (bs.status === "processing") nextStatus = "processing";
    }

    await updateAdminOrderRecord(trackingCode, {
      status: nextStatus,
      providerReference: bs.providerReference ?? target.providerReference,
      adminNote: bs.failureReason ?? body.adminNote ?? target.adminNote,
    });

    await recordAuditLog(
      session.actorEmail,
      "order_status_sync",
      trackingCode,
      `Synced status from Bundle Server (${refToCheck}) → ${nextStatus}`
    );

    return NextResponse.json({
      ok: bs.ok,
      status: nextStatus,
      providerReference: bs.providerReference ?? target.providerReference,
    });
  }

  if (body.action === "update_status" && body.status) {
    if (body.status === "refunded") {
      if (target.status === "refunded") {
        return NextResponse.json(
          { error: "Order has already been refunded." },
          { status: 409 }
        );
      }
      const refToCheck = target.providerReference || target.trackingCode;
      const upstream = await checkBundleServerOrderStatus(refToCheck);
      if (upstream.ok && upstream.status === "delivered") {
        await updateAdminOrderRecord(trackingCode, {
          status: "delivered",
          providerReference: upstream.providerReference ?? target.providerReference,
        });
        return NextResponse.json(
          {
            error:
              "Upstream Bundle Server confirmed this order was delivered — refund blocked.",
          },
          { status: 409 }
        );
      }
    }

    await updateAdminOrderRecord(trackingCode, {
      status: body.status,
      adminNote: body.adminNote,
    });
    await recordAuditLog(
      session.actorEmail,
      body.status === "refunded" ? "order_refund" : "order_status_update",
      trackingCode,
      `Marked ${body.status}${body.adminNote ? ` (${body.adminNote})` : ""}`
    );
    return NextResponse.json({ ok: true, status: body.status });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const clearFailed = searchParams.get("clearFailed") === "1";
  const trackingCode = searchParams.get("trackingCode")?.trim().toUpperCase();

  if (clearFailed) {
    const removed = await clearFailedOrdersRecord();
    await recordAuditLog(
      session.actorEmail,
      "orders_clear_failed",
      "Failed Orders",
      `Cleared ${removed} failed order(s)`
    );
    return NextResponse.json({ ok: true, removed });
  }

  if (!trackingCode) {
    return NextResponse.json(
      { error: "trackingCode or clearFailed=1 is required." },
      { status: 400 }
    );
  }

  await deleteAdminOrderRecord(trackingCode);
  await recordAuditLog(
    session.actorEmail,
    "order_delete",
    trackingCode,
    `Deleted order ${trackingCode}`
  );
  return NextResponse.json({ ok: true });
}