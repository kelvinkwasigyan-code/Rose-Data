import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getAdminOrdersList } from "@/lib/admin-store";
import type { AdminOrder } from "@/lib/admin-types";

export type CustomerTier = "VIP Buyer" | "Frequent Buyer" | "Returning" | "New";

export interface AdminCustomerSummary {
  phoneNumber: string;
  name: string;
  totalOrders: number;
  deliveredOrders: number;
  totalSpentGhs: number;
  networks: string[];
  lastOrderAt: string;
  tier: CustomerTier;
  orders: AdminOrder[];
}

function getCustomerTier(count: number): CustomerTier {
  if (count >= 5) return "VIP Buyer";
  if (count >= 3) return "Frequent Buyer";
  if (count === 2) return "Returning";
  return "New";
}

export async function GET() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { orders } = await getAdminOrdersList();
  const byPhone = new Map<string, AdminOrder[]>();

  for (const order of orders) {
    const key = order.phoneNumber.trim();
    if (!key) continue;
    const list = byPhone.get(key) ?? [];
    list.push(order);
    byPhone.set(key, list);
  }

  const customers: AdminCustomerSummary[] = [];
  for (const [phoneNumber, custOrders] of byPhone.entries()) {
    const sorted = [...custOrders].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const namedOrder = sorted.find((o) => o.recipientName?.trim());
    const validSpendOrders = sorted.filter(
      (o) => o.status !== "failed" && o.status !== "refunded"
    );
    const totalSpentGhs = validSpendOrders.reduce(
      (sum, o) => sum + o.priceGhs,
      0
    );
    const deliveredOrders = sorted.filter(
      (o) => o.status === "delivered"
    ).length;
    const networks = Array.from(new Set(sorted.map((o) => o.network)));

    customers.push({
      phoneNumber,
      name: namedOrder?.recipientName?.trim() || "Storefront Customer",
      totalOrders: sorted.length,
      deliveredOrders,
      totalSpentGhs: Number(totalSpentGhs.toFixed(2)),
      networks,
      lastOrderAt: sorted[0].createdAt,
      tier: getCustomerTier(sorted.length),
      orders: sorted,
    });
  }

  customers.sort(
    (a, b) =>
      b.totalOrders - a.totalOrders ||
      b.totalSpentGhs - a.totalSpentGhs ||
      new Date(b.lastOrderAt).getTime() - new Date(a.lastOrderAt).getTime()
  );

  return NextResponse.json({ customers });
}
