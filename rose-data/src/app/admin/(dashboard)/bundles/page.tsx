"use client";

import { useEffect, useState } from "react";
import { Lock, Plus, RefreshCw, Tag, Trash2, Unlock } from "lucide-react";
import { NETWORK_META, type NetworkId } from "@/data/bundles";
import type { AdminBundle, PromoCode } from "@/lib/admin-types";

export default function AdminBundlesPage() {
  const [activeTab, setActiveTab] = useState<"bundles" | "promos">("bundles");
  const [bundles, setBundles] = useState<AdminBundle[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [syncingCosts, setSyncingCosts] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [pricingUnlocked, setPricingUnlocked] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState("");
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [editWholesale, setEditWholesale] = useState("");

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
      fetch("/api/admin/pricing/unlock").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(
        ([bJson, pJson, uJson]: [
          { bundles?: AdminBundle[] } | null,
          { promos?: PromoCode[] } | null,
          { unlocked?: boolean } | null,
        ]) => {
          if (!active) return;
          if (bJson?.bundles) setBundles(bJson.bundles);
          if (pJson?.promos) setPromos(pJson.promos);
          if (uJson?.unlocked) setPricingUnlocked(true);
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleUnlockPricing = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError(null);
    setUnlocking(true);
    try {
      const res = await fetch("/api/admin/pricing/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: unlockPassword }),
      });
      const json = (await res.json()) as { unlocked?: boolean; error?: string };
      if (!res.ok || !json.unlocked) {
        setUnlockError(json.error ?? "Incorrect admin password.");
        return;
      }
      setPricingUnlocked(true);
      setUnlockPassword("");
      setSyncNotice("Pricing editor unlocked for 15 minutes.");
    } finally {
      setUnlocking(false);
    }
  };

  const handleSaveInlinePrice = async (bundle: AdminBundle) => {
    const nextPrice = Number(editPrice);
    const nextWholesale = Number(editWholesale);
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) return;

    const res = await fetch("/api/admin/bundles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: bundle.id,
        priceGhs: nextPrice,
        wholesaleCostGhs: Number.isFinite(nextWholesale)
          ? nextWholesale
          : bundle.wholesaleCostGhs,
      }),
    });
    if (res.ok) {
      setBundles((prev) =>
        prev.map((b) =>
          b.id === bundle.id
            ? {
                ...b,
                priceGhs: nextPrice,
                wholesaleCostGhs: Number.isFinite(nextWholesale)
                  ? nextWholesale
                  : b.wholesaleCostGhs,
              }
            : b
        )
      );
      setEditingId(null);
      setSyncNotice(`Updated ${bundle.network} ${bundle.volume} pricing.`);
    } else {
      const err = (await res.json()) as { error?: string };
      setSyncNotice(err.error ?? "Failed to update price.");
    }
  };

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
          {!pricingUnlocked ? (
            <form
              onSubmit={handleUnlockPricing}
              className="flex flex-col justify-between gap-3 rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0F4] text-[#D64572]">
                  <Lock className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#2E1A22]">
                    Pricing Editor Locked
                  </p>
                  <p className="text-xs font-medium text-[#7A5965]">
                    Confirm your admin password to edit Storefront prices,
                    wholesale costs, or add bundles.
                  </p>
                  {unlockError && (
                    <p className="mt-1 text-xs font-semibold text-[#B91C1C]">
                      {unlockError}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="password"
                  required
                  value={unlockPassword}
                  onChange={(e) => setUnlockPassword(e.target.value)}
                  placeholder="Admin password"
                  className="rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2 text-xs font-medium text-[#2E1A22]"
                />
                <button
                  type="submit"
                  disabled={unlocking}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-cta-gradient px-4 py-2 text-xs font-semibold text-white shadow-rose-button whitespace-nowrap"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  <span>{unlocking ? "Unlocking..." : "Unlock Pricing"}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center justify-between rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-semibold text-[#065F46]">
              <span className="inline-flex items-center gap-1.5">
                <Unlock className="h-3.5 w-3.5" />
                Pricing Editor Unlocked (15 min session)
              </span>
            </div>
          )}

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

          <div className="hidden overflow-x-auto rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card lg:block">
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
                        {editingId === b.id ? (
                          <input
                            type="number"
                            step="0.01"
                            value={editWholesale}
                            onChange={(e) => setEditWholesale(e.target.value)}
                            className="w-20 rounded-lg border border-[#F3DCE3] bg-[#FFF7F9] px-2 py-1 text-xs font-semibold text-[#2E1A22]"
                          />
                        ) : (
                          `GHS ${b.wholesaleCostGhs.toFixed(2)}`
                        )}
                      </td>
                      <td className="py-3 pr-4 text-xs font-bold text-[#2E1A22] tabular-slashed">
                        {editingId === b.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              step="0.01"
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              className="w-20 rounded-lg border border-[#F3DCE3] bg-[#FFF7F9] px-2 py-1 text-xs font-bold text-[#2E1A22]"
                            />
                            <button
                              type="button"
                              onClick={() => void handleSaveInlinePrice(b)}
                              className="rounded-full bg-rose-cta-gradient px-2.5 py-1 text-[11px] font-semibold text-white whitespace-nowrap"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!pricingUnlocked}
                            onClick={() => {
                              setEditingId(b.id);
                              setEditPrice(String(b.priceGhs));
                              setEditWholesale(String(b.wholesaleCostGhs));
                            }}
                            title={
                              pricingUnlocked
                                ? "Click to edit price"
                                : "Unlock pricing to edit"
                            }
                            className="hover:text-[#D64572] disabled:cursor-not-allowed"
                          >
                            GHS {b.priceGhs.toFixed(2)}
                          </button>
                        )}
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

          {/* Zero-horizontal-scroll Mobile Bundle Cards */}
          <div className="space-y-3 lg:hidden">
            {bundles.map((b) => {
              const netMeta = NETWORK_META[b.network];
              const marginGhs = b.priceGhs - b.wholesaleCostGhs;
              const marginPct =
                b.priceGhs > 0 ? (marginGhs / b.priceGhs) * 100 : 0;

              return (
                <div
                  key={b.id}
                  className="rounded-2xl border border-[#F3DCE3] bg-white p-4 shadow-rose-card"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${netMeta.badgeBg} ${netMeta.badgeText} ${netMeta.badgeBorder}`}
                      >
                        {b.network}
                      </span>
                      <span className="text-sm font-bold text-[#2E1A22] tabular-slashed">
                        {b.volume}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleToggleStock(b)}
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
                        b.inStock
                          ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                          : "border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]"
                      }`}
                    >
                      {b.inStock ? "In Stock" : "Out of Stock"}
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] p-2.5 text-xs tabular-slashed">
                    <div>
                      <p className="text-[11px] font-medium text-[#7A5965]">
                        Wholesale
                      </p>
                      <p className="font-semibold text-[#2E1A22]">
                        GHS {b.wholesaleCostGhs.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-[#7A5965]">
                        Selling
                      </p>
                      <p className="font-bold text-[#D64572]">
                        GHS {b.priceGhs.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-[#7A5965]">
                        Margin
                      </p>
                      <p className="font-semibold text-[#059669]">
                        +{marginPct.toFixed(0)}%
                      </p>
                    </div>
                  </div>

                  {editingId === b.id ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        step="0.01"
                        value={editWholesale}
                        onChange={(e) => setEditWholesale(e.target.value)}
                        placeholder="Cost"
                        className="w-24 rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-2.5 py-1.5 text-xs font-semibold text-[#2E1A22]"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        placeholder="Price"
                        className="w-24 rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-2.5 py-1.5 text-xs font-bold text-[#2E1A22]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveInlinePrice(b)}
                        className="rounded-full bg-rose-cta-gradient px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={!pricingUnlocked}
                        onClick={() => {
                          setEditingId(b.id);
                          setEditPrice(String(b.priceGhs));
                          setEditWholesale(String(b.wholesaleCostGhs));
                        }}
                        className="rounded-full border border-[#F3DCE3] bg-white px-3 py-1.5 text-xs font-semibold text-[#2E1A22] disabled:opacity-50 whitespace-nowrap"
                      >
                        {pricingUnlocked ? "Edit Price" : "Locked"}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDeleteBundle(b.id)}
                        aria-label={`Delete ${b.network} ${b.volume}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965] hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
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