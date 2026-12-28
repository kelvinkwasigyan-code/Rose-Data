"use client";

import { useEffect, useState } from "react";
import { Plus, RefreshCw, Tag, Trash2 } from "lucide-react";
import { NETWORK_META, type NetworkId } from "@/data/bundles";
import type { AdminBundle, PromoCode } from "@/lib/admin-types";

export default function AdminBundlesPage() {
  const [activeTab, setActiveTab] = useState<"bundles" | "promos">("bundles");
  const [bundles, setBundles] = useState<AdminBundle[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [syncingCosts, setSyncingCosts] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [bNetwork, setBNetwork] = useState<NetworkId>("MTN");
  const [bVolume, setBVolume] = useState("");
  const [bWholesale, setBWholesale] = useState("");
  const [bPrice, setBPrice] = useState("");
  const [bValidity, setBValidity] = useState("Non-Expiry");

  const [pCode, setPCode] = useState("");
  const [pType, setPType] = useState<"percent" | "flat">("percent");
  const [pValue, setPValue] = useState("");
  const [pExpiry, setPExpiry] = useState("");
  const [pLimit, setPLimit] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/bundles").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/promos").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(
        ([bJson, pJson]: [
          { bundles?: AdminBundle[] } | null,
          { promos?: PromoCode[] } | null,
        ]) => {
          if (!active) return;
          if (bJson?.bundles) setBundles(bJson.bundles);
          if (pJson?.promos) setPromos(pJson.promos);
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleCreateBundle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bVolume.trim() || !bPrice) return;
    const res = await fetch("/api/admin/bundles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        network: bNetwork,
        volume: bVolume.trim(),
        wholesaleCostGhs: Number(bWholesale || 0),
        priceGhs: Number(bPrice),
        validity: bValidity.trim() || "Non-Expiry",
        inStock: true,
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as { bundle: AdminBundle };
      setBundles((prev) => [json.bundle, ...prev]);
      setBVolume("");
      setBWholesale("");
      setBPrice("");
    }
  };

  const handleToggleStock = async (bundle: AdminBundle) => {
    const nextInStock = !bundle.inStock;
    setBundles((prev) =>
      prev.map((b) => (b.id === bundle.id ? { ...b, inStock: nextInStock } : b))
    );
    await fetch("/api/admin/bundles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: bundle.id, inStock: nextInStock }),
    });
  };

  const handleDeleteBundle = async (id: string) => {
    setBundles((prev) => prev.filter((b) => b.id !== id));
    await fetch(`/api/admin/bundles?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pCode.trim() || !pValue) return;
    const res = await fetch("/api/admin/promos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: pCode.trim().toUpperCase(),
        discountType: pType,
        discountValue: Number(pValue),
        expiresAt: pExpiry,
        usageLimit: pLimit ? Number(pLimit) : null,
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as { promo: PromoCode };
      setPromos((prev) => [json.promo, ...prev]);
      setPCode("");
      setPValue("");
      setPExpiry("");
      setPLimit("");
    }
  };

  const handleTogglePromo = async (promo: PromoCode) => {
    const nextActive = !promo.active;
    setPromos((prev) =>
      prev.map((p) => (p.id === promo.id ? { ...p, active: nextActive } : p))
    );
    await fetch("/api/admin/promos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: promo.id, active: nextActive }),
    });
  };

  const handleDeletePromo = async (id: string) => {
    setPromos((prev) => prev.filter((p) => p.id !== id));
    await fetch(`/api/admin/promos?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  };

  const handleSyncBaseCosts = async () => {
    if (syncingCosts) return;
    setSyncingCosts(true);
    setSyncNotice(null);
    try {
      const res = await fetch("/api/admin/bundles", { method: "PUT" });
      if (res.ok) {
        const json = (await res.json()) as {
          synced: number;
          bundles: AdminBundle[];
          fromProvider: boolean;
        };
        setBundles(json.bundles);
        setSyncNotice(
          json.fromProvider
            ? `Synced ${json.synced} wholesale costs from Bundle Server.`
            : "Bundle Server API key not configured; kept local base costs."
        );
      }
    } finally {
      setSyncingCosts(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#2E1A22] sm:text-3xl">
            Bundles &amp; Promos
          </h1>
          <p className="mt-1 text-xs font-medium text-[#7A5965] sm:text-sm">
            Manage data bundle stock, wholesale margins, and promo discount
            codes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeTab === "bundles" && (
            <button
              type="button"
              disabled={syncingCosts}
              onClick={() => void handleSyncBaseCosts()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-white px-4 py-2 text-xs font-semibold text-[#2E1A22] shadow-rose-card transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#D64572] ${syncingCosts ? "animate-spin" : ""}`}
              />
              <span>Sync Base Costs from Bundle Server</span>
            </button>
          )}

          <div
            role="tablist"
            className="inline-flex rounded-2xl border border-[#F3DCE3] bg-white p-1 shadow-rose-card"
          >
            {(["bundles", "promos"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                onClick={() => setActiveTab(tab)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                  activeTab === tab
                    ? "bg-rose-cta-gradient text-white shadow-rose-button"
                    : "text-[#7A5965] hover:text-[#2E1A22]"
                }`}
              >
                {tab === "bundles" ? "Data Bundles" : "Promo Codes"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {syncNotice && (
        <p className="rounded-2xl border border-[#F3DCE3] bg-white px-4 py-2.5 text-xs font-semibold text-[#D64572] shadow-rose-card">
          {syncNotice}
        </p>
      )}

      {activeTab === "bundles" ? (
        <>
          <form
            onSubmit={handleCreateBundle}
            className="grid grid-cols-1 gap-3 rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:grid-cols-6"
          >
            <select
              aria-label="Network"
              value={bNetwork}
              onChange={(e) => setBNetwork(e.target.value as NetworkId)}
              className="rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-semibold text-[#2E1A22]"
            >
              <option value="MTN">MTN</option>
              <option value="Telecel">Telecel</option>
              <option value="AT">AT</option>
            </select>
            <input
              type="text"
              required
              placeholder="Volume (e.g. 8 GB)"
              value={bVolume}
              onChange={(e) => setBVolume(e.target.value)}
              className="rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-medium text-[#2E1A22]"
            />
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="Wholesale GHS"
              value={bWholesale}
              onChange={(e) => setBWholesale(e.target.value)}
              className="rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-medium text-[#2E1A22] tabular-slashed"
            />
            <input
              type="number"
              step="0.01"
              min="1"
              required
              placeholder="Selling GHS"
              value={bPrice}
              onChange={(e) => setBPrice(e.target.value)}
              className="rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-medium text-[#2E1A22] tabular-slashed"
            />
            <input
              type="text"
              placeholder="Validity"
              value={bValidity}
              onChange={(e) => setBValidity(e.target.value)}
              className="rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-medium text-[#2E1A22]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-cta-gradient px-4 py-2 text-xs font-semibold text-white shadow-rose-button whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Bundle</span>
            </button>
          </form>

          <div className="overflow-x-auto rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#F3DCE3] text-xs font-semibold text-[#7A5965]">
                  <th className="pb-3 pr-4">Network</th>
                  <th className="pb-3 pr-4">Volume</th>
                  <th className="pb-3 pr-4">Wholesale</th>
                  <th className="pb-3 pr-4">Selling</th>
                  <th className="pb-3 pr-4">Profit Margin</th>
                  <th className="pb-3 pr-4">Stock</th>
                  <th className="pb-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3DCE3]/70">
                {bundles.map((b) => {
                  const netMeta = NETWORK_META[b.network];
                  const marginGhs = b.priceGhs - b.wholesaleCostGhs;
                  const marginPct =
                    b.priceGhs > 0 ? (marginGhs / b.priceGhs) * 100 : 0;

                  return (
                    <tr key={b.id}>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${netMeta.badgeBg} ${netMeta.badgeText} ${netMeta.badgeBorder}`}
                        >
                          {b.network}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs font-bold text-[#2E1A22] tabular-slashed">
                        {b.volume} ({b.validity})
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium text-[#7A5965] tabular-slashed">
                        GHS {b.wholesaleCostGhs.toFixed(2)}
                      </td>
                      <td className="py-3 pr-4 text-xs font-bold text-[#2E1A22] tabular-slashed">
                        GHS {b.priceGhs.toFixed(2)}
                      </td>
                      <td className="py-3 pr-4 text-xs font-semibold text-[#059669] tabular-slashed">
                        +GHS {marginGhs.toFixed(2)} ({marginPct.toFixed(0)}%)
                      </td>
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() => void handleToggleStock(b)}
                          className={`rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap ${
                            b.inStock
                              ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                              : "border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]"
                          }`}
                        >
                          {b.inStock ? "In Stock" : "Out of Stock"}
                        </button>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleDeleteBundle(b.id)}
                          aria-label={`Delete ${b.network} ${b.volume}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965] hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <form
            onSubmit={handleCreatePromo}
            className="grid grid-cols-1 gap-3 rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:grid-cols-6"
          >
            <input
              type="text"
              required
              placeholder="Code (e.g. ROSE15)"
              value={pCode}
              onChange={(e) => setPCode(e.target.value)}
              className="rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-semibold uppercase text-[#2E1A22] tabular-slashed"
            />
            <select
              aria-label="Discount type"
              value={pType}
              onChange={(e) => setPType(e.target.value as "percent" | "flat")}
              className="rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-semibold text-[#2E1A22]"
            >
              <option value="percent">% Off</option>
              <option value="flat">Flat GHS Off</option>
            </select>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              placeholder="Value"
              value={pValue}
              onChange={(e) => setPValue(e.target.value)}
              className="rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-medium text-[#2E1A22] tabular-slashed"
            />
            <input
              type="date"
              aria-label="Expiry date"
              value={pExpiry}
              onChange={(e) => setPExpiry(e.target.value)}
              className="rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-medium text-[#2E1A22]"
            />
            <input
              type="number"
              min="1"
              placeholder="Usage limit"
              value={pLimit}
              onChange={(e) => setPLimit(e.target.value)}
              className="rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-2 text-xs font-medium text-[#2E1A22] tabular-slashed"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-cta-gradient px-4 py-2 text-xs font-semibold text-white shadow-rose-button whitespace-nowrap"
            >
              <Tag className="h-3.5 w-3.5" />
              <span>Create Promo</span>
            </button>
          </form>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {promos.map((promo) => (
              <div
                key={promo.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#F3DCE3] bg-white p-4 shadow-rose-card"
              >
                <div>
                  <p className="font-mono text-base font-bold text-[#2E1A22] tabular-slashed">
                    {promo.code}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[#7A5965] tabular-slashed">
                    {promo.discountType === "percent"
                      ? `${promo.discountValue}% off`
                      : `GHS ${promo.discountValue.toFixed(2)} off`}{" "}
                    • Used {promo.usedCount}
                    {promo.usageLimit ? `/${promo.usageLimit}` : ""}
                    {promo.expiresAt ? ` • Exp ${promo.expiresAt}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleTogglePromo(promo)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap ${
                      promo.active
                        ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                        : "border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965]"
                    }`}
                  >
                    {promo.active ? "Active" : "Paused"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeletePromo(promo.id)}
                    aria-label={`Delete promo ${promo.code}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965] hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}