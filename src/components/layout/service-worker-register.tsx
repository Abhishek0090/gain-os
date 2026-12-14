"use client";

import { useEffect } from "react";
// Side effect: starts listening for the install prompt as soon as the app hydrates.
import "@/lib/pwa-install";

/** Registers /sw.js in production builds. Dev is skipped so the worker never interferes with hot reload. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch((error: unknown) => {
      console.error("Service worker registration failed", error);
    });
  }, []);
  return null;
}
