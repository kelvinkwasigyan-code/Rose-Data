import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  getStockWalletBalance,
  isBundleServerConfigured,
} from "@/lib/bundle-server";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isBundleServerConfigured()) {
    return NextResponse.json({
      configured: false,
      wallet: null,
    });
  }

  const result = await getStockWalletBalance();
  if (!result.ok || !result.data) {
    return NextResponse.json(
      {
        configured: true,
        wallet: null,
        error: result.error ?? "Unable to load stock wallet",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    configured: true,
    wallet: result.data,
  });
}