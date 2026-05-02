"use client";

import useSWR from "swr";
import Link from "next/link";
import { useState } from "react";
import { formatPrice } from "@/app/lib/format";

type Product = {
  _id: string;
  sku: string;
  name: string;
  price: number;
  stockQty: number;
  lowStockThreshold: number;
};

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function ProductsPage() {
  const [q, setQ] = useState("");
  const url = q ? `/api/products?search=${encodeURIComponent(q)}` : "/api/products";
  const { data, isLoading } = useSWR<{ products: Product[] }>(url, fetcher);

  const products = data?.products ?? [];

  return (
    <div className="space-y-4">
      <header className="pt-2">
        <p className="text-xs font-bold tracking-widest text-mint">INVENTORY</p>
        <h1 className="font-display text-3xl font-bold mt-1">Products</h1>
      </header>

      <input
        type="text"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search by name or SKU…"
        className="w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:border-mint"
      />

      {isLoading && <p className="text-muted text-sm">Loading…</p>}

      {!isLoading && products.length === 0 && (
        <div className="bg-white rounded-2xl border border-line p-6 text-center">
          <p className="text-muted">No products yet.</p>
          <Link href="/scan"
                className="inline-block mt-3 px-4 py-2 rounded-xl bg-mint text-navy font-semibold">
            Start scanning
          </Link>
        </div>
      )}

      <ul className="space-y-2">
        {products.map((p) => {
          const low = p.stockQty <= p.lowStockThreshold;
          return (
            <li key={p._id}>
              <Link
                href={`/products/${p._id}`}
                className="flex items-center justify-between bg-white border border-line rounded-2xl px-4 py-3 shadow-sm"
              >
                <div className="min-w-0">
                  <div className="font-semibold truncate">{p.name}</div>
                  <div className="text-xs text-muted font-mono">{p.sku}</div>
                </div>
                <div className="text-right pl-3">
                  <div className="font-mono">{formatPrice(p.price)}</div>
                  <div className={"text-xs " + (low ? "text-coral font-semibold" : "text-muted")}>
                    {p.stockQty} in stock{low ? " · low" : ""}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
