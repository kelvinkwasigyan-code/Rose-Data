"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AlertTriangle, CheckCircle2, Radio, Save } from "lucide-react";
import {
  getNetworkStatusesServerSnapshot,
  getNetworkStatusesSnapshot,
  NETWORK_META,
  NETWORK_STATUS_META,
  saveNetworkStatuses,
  subscribeNetworkStatuses,
  type NetworkId,
  type NetworkSpeedStatus,
} from "@/data/bundles";

const NETWORKS: NetworkId[] = ["MTN", "Telecel", "AT"];
const STATUS_OPTIONS: NetworkSpeedStatus[] = ["Fast", "Normal", "Delayed", "Paused"];

const MARQUEE_PRESETS = [
  {
    label: "Instant Delivery",
    text: "Instant delivery on most orders • MTN, Telecel & AT non-expiry bundles • Pay easily with MoMo or Paystack • Live RD tracking with every purchase • Automated top-ups 24/7",
  },
  {
    label: "Slow Network Notice",
    text: "Notice: Carrier network queues are slightly slower than usual • Orders are still processing automatically • Track your RD-XXXX code live anytime",
  },
];

export default function AdminStorefrontPage() {
  const [marqueeText, setMarqueeText] = useState(MARQUEE_PRESETS[0].text);
  const [marqueeEnabled, setMarqueeEnabled] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState(
    "We are performing brief scheduled maintenance. Order tracking remains online."
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const networkStatuses = useSyncExternalStore(
    subscribeNetworkStatuses,
    getNetworkStatusesSnapshot,
    getNetworkStatusesServerSnapshot
  );

  useEffect(() => {
    let active = true;
    fetch("/api/admin/storefront")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          json: {
            marqueeText?: string;
            marqueeEnabled?: boolean;
            maintenanceMode?: boolean;
            maintenanceMessage?: string;
          } | null
        ) => {
          if (!active || !json) return;
          if (json.marqueeText !== undefined) setMarqueeText(json.marqueeText);
          if (json.marqueeEnabled !== undefined)
            setMarqueeEnabled(json.marqueeEnabled);
          if (json.maintenanceMode !== undefined)
            setMaintenanceMode(json.maintenanceMode);
          if (json.maintenanceMessage !== undefined)
            setMaintenanceMessage(json.maintenanceMessage);
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const flashSaved = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2400);
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/storefront", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ marqueeText, marqueeEnabled }),
    });
    if (res.ok) flashSaved("Top marquee banner updated.");
  };

  const handleToggleMaintenance = async () => {
    const next = !maintenanceMode;
    setMaintenanceMode(next);
    const res = await fetch("/api/admin/storefront", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ maintenanceMode: next, maintenanceMessage }),
    });
    if (res.ok) {
      flashSaved(
        next ? "Maintenance mode enabled." : "Maintenance mode disabled."
      );
    }
  };

  const handleSaveMaintenanceMessage = async () => {
    const res = await fetch("/api/admin/storefront", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ maintenanceMode, maintenanceMessage }),
    });
    if (res.ok) flashSaved("Maintenance message saved.");
  };

  const handleNetworkStatus = async (
    network: NetworkId,
    status: NetworkSpeedStatus
  ) => {
    saveNetworkStatuses({ ...networkStatuses, [network]: status });
    const res = await fetch("/api/admin/status", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ network, status }),
    });
    if (res.ok) flashSaved(`${network} status set to ${status}.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#2E1A22] sm:text-3xl">
            Storefront &amp; Controls
          </h1>
          <p className="mt-1 text-xs font-medium text-[#7A5965] sm:text-sm">
            Control the top announcement marquee, live network speed pills, and
            maintenance mode.
          </p>
        </div>

        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-semibold text-[#065F46]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {savedNotice}
          </span>
        )}
      </div>

      {/* Top Marquee Editor */}
      <section className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3DCE3] pb-4">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-[#D64572]" />
            <h2 className="font-sans text-base font-bold text-[#2E1A22]">
              Top Marquee Announcement Banner
            </h2>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={marqueeEnabled}
            onClick={() => setMarqueeEnabled((prev) => !prev)}
            className={`rounded-full border px-3.5 py-1 text-xs font-semibold whitespace-nowrap ${
              marqueeEnabled
                ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                : "border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965]"
            }`}
          >
            {marqueeEnabled ? "Banner Enabled" : "Banner Disabled"}
          </button>
        </div>

        <form onSubmit={handleSaveBanner} className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#7A5965]">
              Quick presets:
            </span>
            {MARQUEE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setMarqueeText(preset.text)}
                className="rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-3 py-1 text-xs font-semibold text-[#D64572] hover:bg-[#FFF0F4] whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <textarea
            rows={2}
            value={marqueeText}
            onChange={(e) => setMarqueeText(e.target.value)}
            aria-label="Top marquee announcement text"
            className="w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-4 py-2.5 text-sm font-medium text-[#2E1A22] focus:border-[#D64572] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
          />

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-cta-gradient px-5 py-2 text-xs font-semibold text-white shadow-rose-button whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Marquee Banner</span>
          </button>
        </form>
      </section>

      {/* Live Network Status Pills */}
      <section className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6">
        <h2 className="font-sans text-base font-bold text-[#2E1A22]">
          Live Network Status Pills
        </h2>
        <p className="mt-1 text-xs font-medium text-[#7A5965]">
          Independently toggle Fast, Normal, or Delayed for each carrier.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {NETWORKS.map((net) => {
            const netMeta = NETWORK_META[net];
            const current = networkStatuses[net];
            return (
              <div
                key={net}
                className={`rounded-2xl border p-4 ${netMeta.cardSurface} ${netMeta.cardBorder}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${netMeta.badgeBg} ${netMeta.badgeText} ${netMeta.badgeBorder}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${netMeta.accentDot}`}
                    />
                    {netMeta.fullName}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-1.5">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = current === opt;
                    const optMeta = NETWORK_STATUS_META[opt];
                    return (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={active}
                        onClick={() => void handleNetworkStatus(net, opt)}
                        className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold whitespace-nowrap ${
                          active
                            ? "border-[#D64572] bg-white text-[#2E1A22] shadow-rose-card"
                            : "border-[#F3DCE3] bg-white/70 text-[#7A5965]"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${optMeta.dotClass}`}
                        />
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Maintenance Mode */}
      <section className="rounded-3xl border border-[#F3DCE3] bg-white p-5 shadow-rose-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3DCE3] pb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#D64572]" />
            <div>
              <h2 className="font-sans text-base font-bold text-[#2E1A22]">
                Maintenance Mode
              </h2>
              <p className="text-xs font-medium text-[#7A5965]">
                Pauses new checkouts while keeping order tracking online.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={maintenanceMode}
            onClick={() => void handleToggleMaintenance()}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold whitespace-nowrap ${
              maintenanceMode
                ? "border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]"
                : "border-[#F3DCE3] bg-[#FFF7F9] text-[#7A5965]"
            }`}
          >
            {maintenanceMode ? "Maintenance ON" : "Storefront Live"}
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <label
            htmlFor="maintenance-msg"
            className="block text-xs font-semibold text-[#2E1A22]"
          >
            Customer Maintenance Message
          </label>
          <input
            id="maintenance-msg"
            type="text"
            value={maintenanceMessage}
            onChange={(e) => setMaintenanceMessage(e.target.value)}
            className="w-full rounded-2xl border border-[#F3DCE3] bg-[#FFF7F9] px-4 py-2.5 text-sm font-medium text-[#2E1A22]"
          />
          <button
            type="button"
            onClick={() => void handleSaveMaintenanceMessage()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#F3DCE3] bg-[#FFF7F9] px-4 py-2 text-xs font-semibold text-[#2E1A22] hover:bg-[#FFF0F4] whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5 text-[#D64572]" />
            <span>Save Message</span>
          </button>
        </div>
      </section>
    </div>
  );
}