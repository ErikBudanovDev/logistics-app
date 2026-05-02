"use client";

import useSWR from "swr";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatPrice } from "@/app/lib/format";

type Product = {
  _id: string;
  sku: string;
  name: string;
  price: number;
  stockQty: number;
  lowStockThreshold: number;
  categoryId: string | null;
};

type Category = {
  _id: string;
  name: string;
  color: string | null;
  productCount?: number;
};

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function ProductsPage() {
  const [q, setQ] = useState("");
  // null = "All", "none" = uncategorized, otherwise a category id
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  const productsUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (q) params.set("search", q);
    if (categoryFilter) params.set("category", categoryFilter);
    const qs = params.toString();
    return qs ? `/api/products?${qs}` : "/api/products";
  }, [q, categoryFilter]);

  const { data, isLoading } = useSWR<{ products: Product[] }>(productsUrl, fetcher);
  const { data: catData } = useSWR<{ categories: Category[] }>("/api/categories", fetcher);

  const products = data?.products ?? [];
  const categories = catData?.categories ?? [];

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

      {/* Category filter chips. Hidden until at least one category exists. */}
      {categories.length > 0 && (
        <div className="-mx-4 px-4 overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            <Chip
              active={categoryFilter === null}
              onClick={() => setCategoryFilter(null)}
            >
              All
            </Chip>
            {categories.map((c) => (
              <Chip
                key={c._id}
                active={categoryFilter === c._id}
                onClick={() => setCategoryFilter(c._id)}
                color={c.color ?? undefined}
              >
                {c.name}
              </Chip>
            ))}
            <Chip
              active={categoryFilter === "none"}
              onClick={() => setCategoryFilter("none")}
            >
              Uncategorized
            </Chip>
          </div>
        </div>
      )}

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
          const cat = p.categoryId ? categories.find((c) => c._id === p.categoryId) : null;
          return (
            <li key={p._id}>
              <Link
                href={`/products/${p._id}`}
                className="flex items-center justify-between bg-white border border-line rounded-2xl px-4 py-3 shadow-sm"
              >
                <div className="min-w-0">
                  <div className="font-semibold truncate">{p.name}</div>
                  <div className="text-xs text-muted font-mono flex items-center gap-2">
                    <span>{p.sku}</span>
                    {cat && (
                      <span className="flex items-center gap-1 font-sans normal-case">
                        <span
                          className="inline-block w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: cat.color ?? "#94A3B8" }}
                        />
                        {cat.name}
                      </span>
                    )}
                  </div>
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

function Chip({
  children,
  active,
  onClick,
  color,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
  color?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border whitespace-nowrap " +
        (active
          ? "bg-navy text-white border-navy"
          : "bg-white text-ink border-line")
      }
    >
      {color && (
        <span
          className="inline-block w-2 h-2 rounded-full"
          style={{ backgroundColor: color }}
        />
      )}
      {children}
    </button>
  );
}
