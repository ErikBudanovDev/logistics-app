"use client";

import useSWR, { useSWRConfig } from "swr";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatPrice, formatTime, parsePriceToCents } from "@/app/lib/format";
import CategoryPicker from "@/app/components/CategoryPicker";

type Product = {
  _id: string;
  sku: string;
  name: string;
  price: number;
  stockQty: number;
  lowStockThreshold: number;
  categoryId: string | null;
};

type Txn = {
  _id: string;
  type: "IN" | "OUT";
  qty: number;
  total: number;
  unitPrice: number;
  at: string;
};

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const id = params.id;

  const { data } = useSWR<{ product: Product; transactions: Txn[] }>(
    id ? `/api/products/${id}` : null,
    fetcher
  );

  const [name, setName] = useState("");
  const [priceStr, setPriceStr] = useState("");
  const [thresholdStr, setThresholdStr] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!data?.product) return;
    setName(data.product.name);
    setPriceStr((data.product.price / 100).toFixed(2));
    setThresholdStr(String(data.product.lowStockThreshold));
    setCategoryId(data.product.categoryId ?? null);
  }, [data?.product]);

  async function onSave() {
    setError(null);
    const price = parsePriceToCents(priceStr);
    if (price === null) { setError("Enter a valid price."); return; }
    setBusy(true);
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          price,
          lowStockThreshold: Math.max(0, Math.floor(Number(thresholdStr) || 0)),
          categoryId,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d?.error ?? "Save failed");
      }
      await mutate(`/api/products/${id}`);
    } catch (err: any) {
      setError(err?.message ?? "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!confirm("Delete this product? Transaction history is kept.")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      router.push("/products");
    } catch (err: any) {
      setError(err?.message ?? "Delete failed");
      setBusy(false);
    }
  }

  if (!data) return <p className="text-muted">Loading…</p>;
  const p = data.product;

  return (
    <div className="space-y-4">
      <header className="pt-2">
        <p className="text-xs font-bold tracking-widest text-mint">PRODUCT</p>
        <h1 className="font-display text-3xl font-bold mt-1">{p.name}</h1>
        <p className="text-muted text-sm font-mono mt-1">{p.sku}</p>
      </header>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="In stock" value={String(p.stockQty)} />
        <Stat label="Price" value={formatPrice(p.price)} />
        <Stat label="Alert at" value={String(p.lowStockThreshold)} />
      </div>

      <section className="bg-white rounded-2xl border border-line p-4 space-y-3">
        <h2 className="font-semibold text-sm">Edit product</h2>
        <Field label="Name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:border-mint"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Price">
            <div className="flex items-center rounded-xl border border-line bg-white">
              <span className="px-3 text-muted">$</span>
              <input
                type="text"
                inputMode="decimal"
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                className="flex-1 py-3 pr-3 outline-none bg-transparent"
              />
            </div>
          </Field>
          <Field label="Low-stock alert at">
            <input
              type="number"
              inputMode="numeric"
              value={thresholdStr}
              onChange={(e) => setThresholdStr(e.target.value)}
              className="w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:border-mint"
            />
          </Field>
        </div>
        <CategoryPicker
          value={categoryId}
          onChange={(id) => setCategoryId(id)}
        />
        {error && <p className="text-coral text-sm">{error}</p>}
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onDelete}
            disabled={busy}
            className="px-4 py-2.5 rounded-xl border border-coral text-coral font-semibold disabled:opacity-50"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={busy}
            className="flex-1 py-2.5 rounded-xl bg-mint text-navy font-semibold disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-line overflow-hidden">
        <header className="px-4 py-3 border-b border-line">
          <h2 className="font-semibold text-sm">History</h2>
        </header>
        {data.transactions.length === 0 ? (
          <p className="py-6 text-center text-muted text-sm">No activity yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {data.transactions.map((t) => (
              <li key={t._id} className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  <span
                    className={
                      "inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold " +
                      (t.type === "IN" ? "bg-mintLight text-mint" : "bg-red-100 text-coral")
                    }
                  >
                    {t.type === "IN" ? "↑" : "↓"}
                  </span>
                  <div>
                    <div className="font-semibold text-sm">
                      {t.type} · qty {t.qty}
                    </div>
                    <div className="text-xs text-muted">
                      {new Date(t.at).toLocaleDateString()} · {formatTime(t.at)}
                    </div>
                  </div>
                </div>
                <div className="font-mono text-sm">{formatPrice(t.total)}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs text-muted block mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-2xl border border-line p-3 text-center">
      <div className="text-[10px] text-muted uppercase tracking-wider">{label}</div>
      <div className="font-display text-xl font-bold mt-0.5">{value}</div>
    </div>
  );
}
