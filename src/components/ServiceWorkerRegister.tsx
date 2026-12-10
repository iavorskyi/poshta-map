"use client";

import { useEffect } from "react";

// Реєструє /sw.js лише в продакшені: у dev кеш статики заважав би HMR.
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((err) => console.error("SW registration failed", err));
  }, []);
  return null;
}
