"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import useSWR, { useSWRConfig } from "swr";

export type Category = {
  _id: string;
  name: string;
  color: string | null;
  productCount?: number;
};

type Props = {
  value: string | null;       // selected categoryId or null for "uncategorized"
  onChange: (id: string | null, name: string | null) => void;
  label?: string;
  /** Render as a wide button (default) or a compact pill row item. */
  variant?: "block" | "compact";
};

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function CategoryPicker({ value, onChange, label = "Category", variant = "block" }: Props) {
  const { data, isLoading } = useSWR<{ categories: Category[] }>("/api/categories", fetcher);
  const { mutate } = useSWRConfig();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const categories = data?.categories ?? [];
  const selected = useMemo(
    () => categories.find((c) => c._id === value) ?? null,
    [categories, value]
  );

  // Show a "+ Create" row only when the typed text doesn't match any existing name.
  const trimmed = query.trim();
  const exactMatch = trimmed
    ? categories.find((c) => c.name.toLowerCase() === trimmed.toLowerCase())
    : null;
  const filtered = trimmed
    ? categories.filter((c) => c.name.toLowerCase().includes(trimmed.toLowerCase()))
    : categories;

  useEffect(() => {
    if (open) {
      // Defer focus to next tick so the sheet has rendered.
      const t = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    } else {
      setQuery("");
      setError(null);
    }
  }, [open]);

  async function createCategory(name: string) {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Failed to create");
      const cat: Category = body.category;
      // Refresh the SWR cache so the new entry shows up everywhere immediately.
      await mutate("/api/categories");
      onChange(cat._id, cat.name);
      setOpen(false);
    } catch (err: any) {
      setError(err?.message ?? "Failed to create");
    } finally {
      setCreating(false);
    }
  }

  function pick(c: Category) {
    onChange(c._id, c.name);
    setOpen(false);
  }

  function clear() {
    onChange(null, null);
    setOpen(false);
  }

  return (
    <div className={variant === "block" ? "block" : ""}>
      {variant === "block" && label && (
        <span className="text-sm text-muted block mb-1.5">{label}</span>
      )}

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-left"
      >
        {selected ? (
          <span className="flex items-center gap-2 min-w-0">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: selected.color ?? "#94A3B8" }}
            />
            <span className="truncate">{selected.name}</span>
          </span>
        ) : (
          <span className="text-muted">Uncategorized</span>
        )}
        <span className="text-muted text-sm pl-2">Change</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/30 flex items-end sm:items-center justify-center"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="px-4 pt-4 pb-3 border-b border-line">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold">Choose category</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="text-muted text-sm px-2 py-1"
                >
                  Close
                </button>
              </div>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search or type a new name…"
                className="w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:border-mint"
              />
            </header>

            <div className="flex-1 overflow-y-auto">
              {/* Always-present "Uncategorized" option */}
              <button
                type="button"
                onClick={clear}
                className={
                  "w-full flex items-center justify-between px-4 py-3 text-left hover:bg-bg " +
                  (value === null ? "bg-mintLight" : "")
                }
              >
                <span className="flex items-center gap-2 text-muted">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-slate-300" />
                  Uncategorized
                </span>
                {value === null && <span className="text-mint text-sm">Selected</span>}
              </button>

              {isLoading && (
                <p className="px-4 py-6 text-muted text-sm text-center">Loading…</p>
              )}

              {!isLoading && filtered.length === 0 && !trimmed && (
                <p className="px-4 py-6 text-muted text-sm text-center">
                  No categories yet. Type a name above to create one.
                </p>
              )}

              <ul className="divide-y divide-line">
                {filtered.map((c) => (
                  <li key={c._id}>
                    <button
                      type="button"
                      onClick={() => pick(c)}
                      className={
                        "w-full flex items-center justify-between px-4 py-3 text-left hover:bg-bg " +
                        (value === c._id ? "bg-mintLight" : "")
                      }
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: c.color ?? "#94A3B8" }}
                        />
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="text-muted text-xs">
                        {typeof c.productCount === "number"
                          ? `${c.productCount} item${c.productCount === 1 ? "" : "s"}`
                          : ""}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>

              {trimmed && !exactMatch && (
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => createCategory(trimmed)}
                  className="w-full flex items-center justify-between px-4 py-3 text-left border-t border-line bg-mintLight/40 disabled:opacity-50"
                >
                  <span className="font-semibold text-mint">+ Create “{trimmed}”</span>
                  <span className="text-xs text-muted">{creating ? "Creating…" : "Tap to add"}</span>
                </button>
              )}

              {error && (
                <p className="px-4 py-3 text-coral text-sm border-t border-line">{error}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
