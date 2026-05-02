"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { parsePriceToCents } from "@/app/lib/format";
import CategoryPicker from "@/app/components/CategoryPicker";

export default function NewProductPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <NewProductForm />
    </Suspense>
  );
}

function NewProductForm() {
  const router = useRouter();
  const params = useSearchParams();
  const sku = (params.get("sku") ?? "").toUpperCase();

  const [name, setName] = useState("");
  const [priceStr, setPriceStr] = useState("");
  const [qtyStr, setQtyStr] = useState("1");
  const [thresholdStr, setThresholdStr] = useState("3");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const price = parsePriceToCents(priceStr);
    if (price === null) { setError("Enter a valid price."); return; }
    if (!name.trim())   { setError("Name required."); return; }

    setBusy(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku,
          name: name.trim(),
          price,
          initialQty: Math.max(0, Math.floor(Number(qtyStr) || 0)),
          lowStockThreshold: Math.max(0, Math.floor(Number(thresholdStr) || 0)),
          categoryId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Failed to save");
      router.push("/scan");
    } catch (err: any) {
      setError(err?.message ?? "Failed to save");
    } finally {
      setBusy(false);
    }
  }

  if (!sku) {
    return (
      <div className="space-y-3">
        <h1 className="font-display text-2xl font-bold">New Product</h1>
        <p className="text-muted">No SKU provided. Go back to <a className="text-mint underline" href="/scan">Scan</a> first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header>
        <p className="text-xs font-bold tracking-widest text-mint">NEW PRODUCT</p>
        <h1 className="font-display text-2xl font-bold mt-1">First time scanning this</h1>
        <p className="text-muted text-sm mt-1">SKU: <span className="font-mono">{sku}</span></p>
      </header>

      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Product name">
          <input
            autoFocus
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Coffee, Croissant…"
            className="w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:border-mint"
          />
        </Field>

        <CategoryPicker
          value={categoryId}
          onChange={(id) => setCategoryId(id)}
        />

        <div className="grid grid-cols-2 gap-3">
          <Field label="Price">
            <div className="flex items-center rounded-xl border border-line bg-white">
              <span className="px-3 text-muted">$</span>
              <input
                type="text"
                inputMode="decimal"
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                placeholder="3.00"
                className="flex-1 py-3 pr-3 outline-none bg-transparent"
              />
            </div>
          </Field>

          <Field label="Initial qty">
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={qtyStr}
              onChange={(e) => setQtyStr(e.target.value)}
              className="w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:border-mint"
            />
          </Field>
        </div>

        <Field label="Low-stock alert at">
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={thresholdStr}
            onChange={(e) => setThresholdStr(e.target.value)}
            className="w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:border-mint"
          />
        </Field>

        {error && <p className="text-coral text-sm">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.push("/scan")}
            className="flex-1 py-3 rounded-xl border border-line bg-white font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="flex-1 py-3 rounded-xl bg-mint text-navy font-semibold disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save product"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm text-muted block mb-1.5">{label}</span>
      {children}
    </label>
  );
}
