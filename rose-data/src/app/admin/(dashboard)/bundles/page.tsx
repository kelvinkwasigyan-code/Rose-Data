"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Lock, Tag, Trash2, Unlock } from "lucide-react";
import { NETWORK_META, type NetworkId } from "@/data/bundles";
import type { AdminBundle, PromoCode } from "@/lib/admin-types";

const NETWORK_ORDER: Record<NetworkId, number> = {
  MTN: 0,
  Telecel: 1,
  AT: 2,
};

function parseVolumeGb(volume: string): number {
  const gb = volume.match(/(\d+(?:\.\d+)?)\s*GB/i);
  if (gb) return Number(gb[1]);
  const mb = volume.match(/(\d+(?:\.\d+)?)\s*MB/i);
  if (mb) return Number(mb[1]) / 1024;
  return 0;
}

export default function AdminBundlesPage() {
  const [activeTab, setActiveTab] = useState<"bundles" | "promos">("bundles");
  const [networkFilter, setNetworkFilter] = useState<NetworkId | "All">("MTN");
  const [bundles, setBundles] = useState<AdminBundle[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [pricingUnlocked, setPricingUnlocked] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState("");
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState("");

  const [pCode, setPCode] = useState("");
  const [pType, setPType] = useState<"percent" | "flat">("percent");
  const [pValue, setPValue] = useState("");
  const [pExpiry, setPExpiry] = useState("");
  const [pLimit, setPLimit] = useState("");

  useEffect(() => {
    let active = true;
    const syncCatalog = () => {
      if (editingId) return;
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
            if (uJson?.unlocked !== undefined) setPricingUnlocked(uJson.unlocked);
          }
        )
        .catch(() => {});
    };

    syncCatalog();
    const timer = window.setInterval(syncCatalog, 15000);
    window.addEventListener("focus", syncCatalog);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", syncCatalog);
    };
  }, [editingId]);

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

  const showNotice = (msg: string) => {
    setSyncNotice(msg);
    window.setTimeout(() => {
      setSyncNotice((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleSaveInlinePrice = async (bundle: AdminBundle) => {
    const nextPrice = Number(editPrice);
    if (!Number.isFinite(nextPrice) || nextPrice <= 0 || savingId) return;

    setSavingId(bundle.id);
    try {
      const res = await fetch("/api/admin/bundles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: bundle.id,
          priceGhs: nextPrice,
        }),
      });
      if (res.ok) {
        setBundles((prev) =>
          prev.map((b) =>
            b.id === bundle.id
              ? {
                  ...b,
                  priceGhs: nextPrice,
                }
              : b
          )
        );
        setEditingId(null);
        showNotice(
          `Saved ${bundle.network} ${bundle.volume} at GHS ${nextPrice.toFixed(2)}.`
        );
        // Immediately re-sync fresh catalog & warm storefront endpoint
        void fetch("/api/admin/bundles", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((j: { bundles?: AdminBundle[] } | null) => {
            if (j?.bundles) setBundles(j.bundles);
          })
          .catch(() => {});
        void fetch("/api/bundles", { cache: "no-store" }).catch(() => {});
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showNotice(err.error ?? "Failed to update price.");
      }
    } catch {
      showNotice("Network error saving price.");
    } finally {
      setSavingId(null);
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

  const sortedBundles = [...bundles].sort((a, b) => {
    const netDiff = NETWORK_ORDER[a.network] - NETWORK_ORDER[b.network];
    if (netDiff !== 0) return netDiff;
    return parseVolumeGb(a.volume) - parseVolumeGb(b.volume);
  });
  const visibleBundles =
    networkFilter === "All"
      ? sortedBundles
      : sortedBundles.filter((b) => b.network === networkFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#2E1A22] sm:text-3xl">
            Bundles &amp; Promos
          </h1>
          <p className="mt-1 text-xs font-medium text-[#7A5965] sm:text-sm">
            Auto-syncing live wholesale costs, retail margins, and promo codes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
        <div
          role="status"
          className="fixed bottom-20 left-4 right-4 z-50 flex items-center gap-2 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-xs font-semibold text-[#065F46] shadow-rose-sheet sm:left-auto sm:right-6 sm:max-w-sm lg:bottom-6"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
          <span>{syncNotice}</span>
        </div>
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
                  className="min-w-0 w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-3.5 py-2 text-xs font-medium text-[#2E1A22] sm:w-auto"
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

          {/* Network Separation Tabs */}
          <div
            role="tablist"
            aria-label="Filter admin bundles by network"
            className="grid grid-cols-4 gap-1.5 rounded-2xl border border-[#F3DCE3] bg-white p-1.5 shadow-rose-card sm:inline-flex"
          >
            {(["MTN", "Telecel", "AT", "All"] as const).map((net) => {
              const active = networkFilter === net;
              const count =
                net === "All"
                  ? bundles.length
                  : bundles.filter((b) => b.network === net).length;
              return (
                <button
                  key={net}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setNetworkFilter(net)}
                  className={`rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? net === "All"
                        ? "bg-rose-cta-gradient text-white shadow-rose-button"
                        : NETWORK_META[net].ctaButton
                      : "text-[#7A5965] hover:bg-[#FFF7F9] hover:text-[#2E1A22]"
                  }`}
                >
                  {net} ({count})
                </button>
              );
            })}
          </div>

          <div className="hidden overflow-x-auto rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card lg:block">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#F3DCE3] text-xs font-semibold text-[#7A5965]">
                  <th className="pb-3 pr-4">Network</th>
                  <th className="pb-3 pr-4">Volume</th>
                  <th className="pb-3 pr-4">Wholesale</th>
                  <th className="pb-3 pr-4">Selling</th>
                  <th className="pb-3 pr-4">Profit</th>
                  <th className="pb-3 pr-4">Stock</th>
                  <th className="pb-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3DCE3]/70">
                {visibleBundles.map((b) => {
                  const netMeta = NETWORK_META[b.network];
                  const marginGhs = b.priceGhs - b.wholesaleCostGhs;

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
                        <span
                          title="Wholesale cost is locked to provider rates"
                          className="inline-flex items-center gap-1"
                        >
                          <Lock className="h-3 w-3 shrink-0 text-[#7A5965]/70" />
                          <span>GHS {b.wholesaleCostGhs.toFixed(2)}</span>
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs font-bold text-[#2E1A22] tabular-slashed">
                        {editingId === b.id ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              void handleSaveInlinePrice(b);
                            }}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              autoFocus
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              className="w-20 rounded-lg border border-[#F3DCE3] bg-[#FFF7F9] px-2 py-1 text-xs font-bold text-[#2E1A22]"
                            />
                            <button
                              type="submit"
                              disabled={savingId === b.id}
                              className="rounded-full bg-rose-cta-gradient px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-60 whitespace-nowrap"
                            >
                              {savingId === b.id ? "Saving..." : "Save"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded-full border border-[#F3DCE3] bg-white px-2 py-1 text-[11px] font-semibold text-[#7A5965] whitespace-nowrap"
                            >
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            disabled={!pricingUnlocked}
                            onClick={() => {
                              setEditingId(b.id);
                              setEditPrice(String(b.priceGhs));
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
                      <td
                        className={`py-3 pr-4 text-xs font-semibold tabular-slashed ${
                          marginGhs >= 0 ? "text-[#059669]" : "text-[#DC2626]"
                        }`}
                      >
                        {marginGhs >= 0 ? "+" : "-"}GHS {Math.abs(marginGhs).toFixed(2)}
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
            {visibleBundles.map((b) => {
              const netMeta = NETWORK_META[b.network];
              const marginGhs = b.priceGhs - b.wholesaleCostGhs;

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
                        Profit
                      </p>
                      <p
                        className={`font-semibold tabular-slashed ${
                          marginGhs >= 0 ? "text-[#059669]" : "text-[#DC2626]"
                        }`}
                      >
                        {marginGhs >= 0 ? "+" : "-"}GHS {Math.abs(marginGhs).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {editingId === b.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSaveInlinePrice(b);
                      }}
                      className="mt-3 flex flex-wrap items-center gap-2"
                    >
                      <span className="inline-flex items-center gap-1 rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-2.5 py-1.5 text-xs font-medium text-[#7A5965] tabular-slashed">
                        <Lock className="h-3 w-3 shrink-0" />
                        <span>Cost GHS {b.wholesaleCostGhs.toFixed(2)}</span>
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        autoFocus
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        placeholder="Selling Price"
                        className="w-24 rounded-xl border border-[#F3DCE3] bg-[#FFF7F9] px-2.5 py-1.5 text-xs font-bold text-[#2E1A22]"
                      />
                      <button
                        type="submit"
                        disabled={savingId === b.id}
                        className="rounded-full bg-rose-cta-gradient px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-60 whitespace-nowrap"
                      >
                        {savingId === b.id ? "Saving..." : "Save"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-full border border-[#F3DCE3] bg-white px-3 py-1.5 text-xs font-semibold text-[#7A5965] whitespace-nowrap"
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={!pricingUnlocked}
                        onClick={() => {
                          setEditingId(b.id);
                          setEditPrice(String(b.priceGhs));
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
                <div className="min-w-0">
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