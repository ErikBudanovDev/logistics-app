"use client";

import { useEffect, useRef, useState } from "react";

type Mode = "IN" | "OUT";

interface ScanResult {
  ok: boolean;
  product?: { name: string; stockQty: number; price: number };
  message: string;
  tone: "success" | "warn" | "error";
}

const REGION_ID = "qr-reader";
const SCAN_LOCK_MS = 1200; // pause after a successful read so we don't double-fire

export default function Scanner() {
  const [mode, setMode] = useState<Mode>("IN");
  const [toast, setToast] = useState<ScanResult | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const modeRef    = useRef<Mode>("IN");
  const lockedRef  = useRef<boolean>(false);
  const scannerRef = useRef<any>(null);

  useEffect(() => { modeRef.current = mode; }, [mode]);

  // Initialize camera once
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;

        const scanner = new Html5Qrcode(REGION_ID, /* verbose */ false);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: { exact: "environment" } as any },
          {
            fps: 10,
            qrbox: (vw: number, vh: number) => {
              const m = Math.floor(Math.min(vw, vh) * 0.7);
              return { width: m, height: m };
            },
            aspectRatio: 1.3333,
          },
          (decoded: string) => onDecoded(decoded),
          () => { /* swallow per-frame "not found" noise */ }
        ).catch(async () => {
          // Some devices reject `exact: environment` — fall back to any camera
          await scanner.start(
            { facingMode: "environment" } as any,
            { fps: 10, qrbox: 250 },
            (decoded: string) => onDecoded(decoded),
            () => {}
          );
        });
      } catch (e: any) {
        setCameraError(
          e?.message?.includes("Permission") || e?.name === "NotAllowedError"
            ? "Camera permission denied. Enable it in browser settings."
            : "Could not start camera."
        );
      }
    })();

    return () => {
      cancelled = true;
      const s = scannerRef.current;
      if (s) {
        s.stop().then(() => s.clear()).catch(() => { /* ignore */ });
        scannerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onDecoded(decoded: string) {
    if (lockedRef.current) return;
    lockedRef.current = true;
    try { (navigator as any).vibrate?.(50); } catch {}

    const sku = decoded.trim().toUpperCase();
    const currentMode = modeRef.current;

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sku, mode: currentMode, qty: 1 }),
      });

      if (res.status === 404) {
        // Unknown SKU in IN mode — go to onboarding form
        window.location.href = `/scan/new?sku=${encodeURIComponent(sku)}`;
        return; // don't release lock; we navigated away
      }

      const data = await res.json();
      if (!res.ok) {
        setToast({ ok: false, message: data?.error ?? "Scan failed", tone: "error" });
      } else {
        const p = data.product;
        setToast({
          ok: true,
          product: p,
          message:
            currentMode === "IN"
              ? `+1 · ${p.name} · stock ${p.stockQty}`
              : `Sold · ${p.name} · stock ${p.stockQty}`,
          tone: data.lowStock ? "warn" : "success",
        });
      }
    } catch {
      setToast({ ok: false, message: "Network error", tone: "error" });
    } finally {
      setTimeout(() => { lockedRef.current = false; }, SCAN_LOCK_MS);
      setTimeout(() => setToast(null), 2500);
    }
  }

  return (
    <div className="space-y-4">
      {/* Mode toggle */}
      <div className="bg-white rounded-2xl p-1.5 grid grid-cols-2 border border-line shadow-sm">
        <button
          type="button"
          onClick={() => setMode("IN")}
          className={
            "py-3 rounded-xl font-semibold text-sm transition-all " +
            (mode === "IN" ? "bg-mint text-navy shadow" : "text-muted")
          }
        >
          STOCK IN
        </button>
        <button
          type="button"
          onClick={() => setMode("OUT")}
          className={
            "py-3 rounded-xl font-semibold text-sm transition-all " +
            (mode === "OUT" ? "bg-coral text-white shadow" : "text-muted")
          }
        >
          STOCK OUT
        </button>
      </div>

      {/* Camera viewport */}
      <div className="relative aspect-square bg-navy rounded-3xl overflow-hidden">
        <div id={REGION_ID} className="w-full h-full" />
        {/* corner brackets */}
        <div className="pointer-events-none absolute inset-6 rounded-2xl border-2 border-white/30" />
        {cameraError && (
          <div className="absolute inset-0 flex items-center justify-center text-white text-center p-6">
            <div>
              <div className="text-3xl mb-2">📷</div>
              <p>{cameraError}</p>
            </div>
          </div>
        )}
      </div>

      <p className="text-center text-muted text-sm">
        {mode === "IN"
          ? "Scan a product to add it to stock."
          : "Scan a product to record a sale."}
      </p>

      {/* Toast */}
      {toast && (
        <div
          className={
            "fixed left-1/2 -translate-x-1/2 bottom-24 max-w-sm w-[90%] rounded-2xl px-5 py-4 shadow-lg z-40 " +
            (toast.tone === "success"
              ? "bg-mint text-navy"
              : toast.tone === "warn"
                ? "bg-amber text-navy"
                : "bg-coral text-white")
          }
          role="status"
        >
          <div className="font-semibold">{toast.message}</div>
          {toast.tone === "warn" && (
            <div className="text-xs mt-1 opacity-90">Stock running low.</div>
          )}
        </div>
      )}
    </div>
  );
}
