"use client";

import { useEffect, useState } from "react";
import { BellRing, CheckCircle2 } from "lucide-react";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function PushSubscribeButton({
  role = "customer",
  label = "Push Alerts",
}: {
  role?: "customer" | "admin";
  label?: string;
}) {
  const [supported, setSupported] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (
        typeof window === "undefined" ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        return;
      }

      if (active) setSupported(true);

      try {
        const reg = await navigator.serviceWorker.ready;
        const existing = await reg.pushManager.getSubscription();
        if (active && existing && Notification.permission === "granted") {
          setSubscribed(true);
        }
      } catch {
        // Ignore service worker readiness errors
      }
    };

    void init();
    return () => {
      active = false;
    };
  }, []);

  if (!supported) return null;

  const togglePush = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      if (subscribed) {
        const current = await reg.pushManager.getSubscription();
        if (current) {
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: current.endpoint }),
          });
          await current.unsubscribe();
        }
        setSubscribed(false);
        setFeedback("Push alerts paused.");
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setFeedback("Notifications blocked in browser settings.");
        return;
      }

      const keyRes = await fetch("/api/push/subscribe");
      const keyJson = (await keyRes.json()) as {
        configured?: boolean;
        publicKey?: string | null;
      };
      if (!keyJson.configured || !keyJson.publicKey) {
        setFeedback("Push keys not configured yet.");
        return;
      }

      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(keyJson.publicKey)
          .buffer as ArrayBuffer,
      });

      const subJson = subscription.toJSON();
      const saveRes = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: subJson.endpoint,
          keys: subJson.keys,
          role,
        }),
      });

      if (saveRes.ok) {
        setSubscribed(true);
        setFeedback("Web push alerts enabled.");
      }
    } catch {
      setFeedback("Unable to enable push alerts on this device.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={() => void togglePush()}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
          subscribed
            ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
            : "border-[var(--border-soft)] bg-[var(--surface-card)] text-[var(--rose-primary)] hover:bg-[var(--surface-tint)]"
        }`}
      >
        {subscribed ? (
          <>
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>{label} On</span>
          </>
        ) : (
          <>
            <BellRing className="h-3.5 w-3.5 shrink-0" />
            <span>{busy ? "Enabling..." : `Enable ${label}`}</span>
          </>
        )}
      </button>
      {feedback && (
        <span className="text-[11px] font-medium text-[var(--rose-muted)]">
          {feedback}
        </span>
      )}
    </div>
  );
}
