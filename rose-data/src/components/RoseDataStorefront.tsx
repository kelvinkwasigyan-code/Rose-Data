"use client";

import { useState } from "react";
import {
  INITIAL_ORDERS,
  type DataBundle,
  type OrderRecord,
} from "@/data/bundles";
import { Navbar } from "./Navbar";
import { HeroSection } from "./HeroSection";
import { BundleGridSection } from "./BundleGridSection";
import { OrderTrackerSection } from "./OrderTrackerSection";
import { CheckoutBottomSheet } from "./CheckoutBottomSheet";

export function RoseDataStorefront() {
  const [selectedBundle, setSelectedBundle] = useState<DataBundle | null>(null);
  const [orders, setOrders] = useState<Record<string, OrderRecord>>(
    INITIAL_ORDERS
  );
  const [activeTrackingCode, setActiveTrackingCode] = useState("RD-1049");

  const handleOrderCreated = (order: OrderRecord) => {
    setOrders((prev) => ({
      ...prev,
      [order.trackingCode]: order,
    }));
  };

  const handleTrackFromCheckout = (trackingCode: string) => {
    setActiveTrackingCode(trackingCode);
    setSelectedBundle(null);
    const trackerEl = document.getElementById("tracker");
    if (trackerEl) {
      trackerEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="flex min-h-svh w-full flex-col overflow-x-hidden bg-[#FFF7F9] text-[#2E1A22]">
      <Navbar />

      <main className="flex-1">
        <HeroSection />
        <BundleGridSection onSelectBundle={setSelectedBundle} />
        <OrderTrackerSection
          orders={orders}
          activeCode={activeTrackingCode}
          onActiveCodeChange={setActiveTrackingCode}
        />
      </main>

      <footer className="border-t border-[#F3DCE3] bg-white/70 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <p className="font-display text-lg font-semibold text-[#2E1A22]">
            Rose Data
          </p>
          <p className="text-xs font-medium text-[#7A5965]">
            Instant MTN, Telecel &amp; AT Data Bundles • Ghana • Mock preview
            mode
          </p>
        </div>
      </footer>

      {selectedBundle && (
        <CheckoutBottomSheet
          key={selectedBundle.id}
          bundle={selectedBundle}
          onClose={() => setSelectedBundle(null)}
          onOrderCreated={handleOrderCreated}
          onTrackOrder={handleTrackFromCheckout}
        />
      )}
    </div>
  );
}