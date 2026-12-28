"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const SPLASH_SESSION_KEY = "rose_splash_shown";

export function SplashScreen() {
  const [phase, setPhase] = useState<"visible" | "fading" | "done">("visible");

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    let alreadyShown = false;
    try {
      if (window.sessionStorage.getItem(SPLASH_SESSION_KEY) === "1") {
        alreadyShown = true;
      } else {
        window.sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
      }
    } catch {
      // Ignore storage errors in restricted environments
    }

    if (alreadyShown) {
      const skipTimer = window.setTimeout(() => setPhase("done"), 0);
      return () => window.clearTimeout(skipTimer);
    }

    const fadeTimer = window.setTimeout(() => {
      setPhase("fading");
    }, 1950);

    const doneTimer = window.setTimeout(() => {
      setPhase("done");
    }, 2550);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex min-h-svh items-center justify-center bg-white transition-[opacity,transform] duration-600 ease-out ${
        phase === "fading"
          ? "pointer-events-none scale-105 opacity-0"
          : "scale-100 opacity-100"
      }`}
    >
      <div className="relative flex items-center justify-center">
        <div
          aria-hidden="true"
          className="rose-splash-halo pointer-events-none absolute h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(214,69,114,0.16)_0%,rgba(255,247,249,0)_72%)] sm:h-80 sm:w-80"
        />
        <Image
          src="/rose-splash.png"
          alt="Rose Data"
          width={280}
          height={280}
          priority
          className="rose-splash-logo relative h-56 w-56 object-contain sm:h-72 sm:w-72"
        />
      </div>
    </div>
  );
}
