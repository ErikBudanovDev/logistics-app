import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/app/lib/db";
import { Product, Transaction } from "@/app/lib/models";
import { getShopId } from "@/app/lib/shop";

export const dynamic = "force-dynamic";

function startOfRange(period: string): Date {
  const d = new Date();
  if (period === "week") {
    d.setDate(d.getDate() - 7); d.setHours(0, 0, 0, 0);
  } else if (period === "month") {
    d.setDate(d.getDate() - 30); d.setHours(0, 0, 0, 0);
  } else {
    d.setHours(0, 0, 0, 0); // today
  }
  return d;
}

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const shopId = getShopId(req);
    const { searchParams } = new URL(req.url);
    const period = searchParams.get("period") ?? "today";
    const since = startOfRange(period);

    const [agg] = await Transaction.aggregate([
      { $match: { shopId, type: "OUT", at: { $gte: since } } },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                revenue:      { $sum: "$total" },
                itemsSold:    { $sum: "$qty" },
                transactions: { $sum: 1 },
              },
            },
          ],
          topProducts: [
            {
              $group: {
                _id: "$productId",
                name:    { $first: "$productName" },
                qty:     { $sum: "$qty" },
                revenue: { $sum: "$total" },
              },
            },
            { $sort: { revenue: -1 } },
            { $limit: 5 },
          ],
          hourly: [
            {
              $group: {
                _id: period === "today"
                  ? { $dateToString: { format: "%H:00", date: "$at" } }
                  : { $dateToString: { format: "%Y-%m-%d", date: "$at" } },
                revenue: { $sum: "$total" },
              },
            },
            { $sort: { _id: 1 } },
          ],
        },
      },
    ]);

    const [lowStock, recent] = await Promise.all([
      Product.find({
        shopId,
        $expr: { $lte: ["$stockQty", "$lowStockThreshold"] },
      })
        .sort({ stockQty: 1 })
        .limit(10)
        .select("name sku stockQty lowStockThreshold")
        .lean(),
      Transaction.find({ shopId }).sort({ at: -1 }).limit(10).lean(),
    ]);

    const totals = agg?.totals?.[0] ?? { revenue: 0, itemsSold: 0, transactions: 0 };

    return NextResponse.json({
      period,
      revenue:      totals.revenue,
      itemsSold:    totals.itemsSold,
      transactions: totals.transactions,
      topProducts:  agg?.topProducts ?? [],
      hourly:       (agg?.hourly ?? []).map((h: any) => ({ label: h._id, revenue: h.revenue })),
      lowStock,
      recent,
    });
  } catch (err) {
    console.error("/api/dashboard error", err);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}
