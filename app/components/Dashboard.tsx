"use client";

import useSWR from "swr";
import Link from "next/link";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import { formatPrice, formatTime } from "@/app/lib/format";

type DashboardData = {
  period: string;
  revenue: number;
  itemsSold: number;
  transactions: number;
  topProducts: { _id: string; name: string; qty: number; revenue: number }[];
  hourly: { label: string; revenue: number }[];
  lowStock: { _id: string; name: string; sku: string; stockQty: number; lowStockThreshold: number }[];
  recent: {
    _id: string; productName: string; type: "IN" | "OUT";
    qty: number; total: number; at: string; sku: string;
  }[];
};

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function Dashboard() {
  const { data, error, isLoading } = useSWR<DashboardData>(
    "/api/dashboard?period=today",
    fetcher,
    { refreshInterval: 5000 }
  );

  if (error) return <p className="text-coral">Failed to load dashboard.</p>;

  const d = data ?? {
    period: "today", revenue: 0, itemsSold: 0, transactions: 0,
    topProducts: [], hourly: [], lowStock: [], recent: [],
  };

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Revenue today" value={formatPrice(d.revenue)} accent="mint" />
        <Stat label="Items sold"    value={String(d.itemsSold)} />
        <Stat label="Transactions"  value={String(d.transactions)} />
        <Stat label="Low stock"     value={String(d.lowStock.length)}
              accent={d.lowStock.length > 0 ? "coral" : undefined} />
      </div>

      {/* Chart */}
      <Card title="Revenue today (hourly)">
        <div className="h-44">
          {d.hourly.length === 0 ? (
            <Empty msg={isLoading ? "Loading…" : "No sales yet today."} />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={d.hourly.map((h) => ({ ...h, revenueDollars: h.revenue / 100 }))}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#00D4A0" stopOpacity={0.6} />
                    <stop offset="100%" stopColor="#00D4A0" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11}
                       tickFormatter={(v) => `$${v}`} width={42} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }}
                  formatter={(v: number) => [`$${v.toFixed(2)}`, "Revenue"]}
                />
                <Area type="monotone" dataKey="revenueDollars"
                      stroke="#00D4A0" strokeWidth={2} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      {/* Top products */}
      <Card title="Top sellers today">
        {d.topProducts.length === 0 ? (
          <Empty msg="Nothing sold yet." />
        ) : (
          <ul className="divide-y divide-line">
            {d.topProducts.map((p) => (
              <li key={p._id} className="flex items-center justify-between py-3">
                <div>
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-xs text-muted">{p.qty} sold</div>
                </div>
                <div className="font-mono text-mint font-semibold">{formatPrice(p.revenue)}</div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Low stock */}
      {d.lowStock.length > 0 && (
        <Card title="Running low" accent="coral">
          <ul className="divide-y divide-line">
            {d.lowStock.map((p) => (
              <li key={p._id}>
                <Link href={`/products/${p._id}`} className="flex items-center justify-between py-3">
                  <div>
                    <div className="font-semibold">{p.name}</div>
                    <div className="text-xs text-muted font-mono">{p.sku}</div>
                  </div>
                  <div className="text-coral font-semibold">{p.stockQty} left</div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Recent activity */}
      <Card title="Recent activity">
        {d.recent.length === 0 ? (
          <Empty msg="No activity yet. Open Scan and start scanning." />
        ) : (
          <ul className="divide-y divide-line">
            {d.recent.map((t) => (
              <li key={t._id} className="flex items-center justify-between py-2.5">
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
                    <div className="font-semibold text-sm">{t.productName}</div>
                    <div className="text-xs text-muted">
                      {t.type} · qty {t.qty} · {formatTime(t.at)}
                    </div>
                  </div>
                </div>
                <div
                  className={"font-mono text-sm " + (t.type === "OUT" ? "text-mint" : "text-muted")}
                >
                  {t.type === "OUT" ? `+${formatPrice(t.total)}` : formatPrice(t.total)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Stat({
  label, value, accent,
}: { label: string; value: string; accent?: "mint" | "coral" }) {
  const color = accent === "mint" ? "text-mint" : accent === "coral" ? "text-coral" : "text-ink";
  return (
    <div className="bg-white rounded-2xl border border-line p-4 shadow-sm">
      <div className="text-xs text-muted">{label}</div>
      <div className={"font-display text-2xl font-bold mt-1 " + color}>{value}</div>
    </div>
  );
}

function Card({
  title, children, accent,
}: { title: string; children: React.ReactNode; accent?: "coral" }) {
  return (
    <section className="bg-white rounded-2xl border border-line shadow-sm overflow-hidden">
      <header className="px-4 py-3 border-b border-line flex items-center justify-between">
        <h2 className={"font-semibold text-sm " + (accent === "coral" ? "text-coral" : "text-ink")}>
          {title}
        </h2>
      </header>
      <div className="px-4">{children}</div>
    </section>
  );
}

function Empty({ msg }: { msg: string }) {
  return <p className="py-6 text-center text-muted text-sm">{msg}</p>;
}
