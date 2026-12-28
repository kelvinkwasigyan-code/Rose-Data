"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "rose_pwa_install_dismissed";

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIosHint, setIsIosHint] = useState(false);
  const [showIosSteps, setShowIosSteps] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    let alreadyDismissed = false;
    try {
      alreadyDismissed = window.localStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      // Ignore storage errors
    }
    if (alreadyDismissed) return;

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
    if (isStandalone) return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    const ua = window.navigator.userAgent;
    const isIos =
      /iPad|iPhone|iPod/.test(ua) &&
      !(window as Window & { MSStream?: unknown }).MSStream;

    let iosTimer: number | undefined;
    if (isIos) {
      iosTimer = window.setTimeout(() => {
        setIsIosHint(true);
      }, 1800);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      if (iosTimer !== undefined) window.clearTimeout(iosTimer);
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  };

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice.catch(() => null);
      if (choice?.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }
    if (isIosHint) {
      setShowIosSteps((prev) => !prev);
    }
  };

  if (dismissed || (!deferredPrompt && !isIosHint)) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-20 z-40 sm:left-6 sm:right-auto sm:max-w-sm">
      <div className="rounded-2xl border border-[#F3DCE3] bg-white/95 p-3 shadow-[0_12px_30px_-8px_rgba(214,69,114,0.25)] backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Image
            src="/rose-logo.png"
            alt="Rose Data"
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 rounded-xl object-contain"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-[#2E1A22]">
              Install Rose Data
            </p>
            <p className="truncate text-[11px] font-medium text-[#7A5965]">
              Add to home screen for instant access
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleInstall()}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-cta-gradient px-3 py-1.5 text-xs font-semibold text-white shadow-rose-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Install</span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#7A5965] hover:bg-[#FFF7F9] hover:text-[#2E1A22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64572]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {showIosSteps && isIosHint && (
          <p className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-[#FFF7F9] px-3 py-2 text-[11px] font-medium text-[#2E1A22]">
            <Share className="h-3.5 w-3.5 shrink-0 text-[#D64572]" />
            <span>
              Tap <strong>Share</strong> in Safari, then choose{" "}
              <strong>Add to Home Screen</strong>.
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
