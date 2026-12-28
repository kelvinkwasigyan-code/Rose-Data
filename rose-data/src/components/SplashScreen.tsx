"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const SPLASH_SESSION_KEY = "rose_splash_shown";

export function SplashScreen() {
  const [phase, setPhase] = useState<"visible" | "fading" | "done">("visible");

  useEffect(() => {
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
    }, 850);

    const doneTimer = window.setTimeout(() => {
      setPhase("done");
    }, 1300);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex min-h-svh items-center justify-center bg-white transition-[opacity,transform] duration-500 ease-out ${
        phase === "fading"
          ? "pointer-events-none scale-105 opacity-0"
          : "scale-100 opacity-100"
      }`}
    >
      <Image
        src="/rose-splash.png"
        alt="Rose Data"
        width={280}
        height={280}
        priority
        className="h-56 w-56 object-contain sm:h-72 sm:w-72"
      />
    </div>
  );
}
