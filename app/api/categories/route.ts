import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/app/lib/db";
import { Category, Product } from "@/app/lib/models";
import { getShopId } from "@/app/lib/shop";
import { pickCategoryColor } from "@/app/lib/categories";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const shopId = getShopId(req);

    // One round-trip: list categories with a denormalized productCount via $lookup.
    // Small shops (<1k products) make this trivial; revisit if dataset grows.
    const categories = await Category.aggregate([
      { $match: { shopId } },
      {
        $lookup: {
          from: "products",
          let: { catId: "$_id", shop: "$shopId" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$shopId", "$$shop"] },
                    { $eq: ["$categoryId", "$$catId"] },
                  ],
                },
              },
            },
            { $count: "n" },
          ],
          as: "_count",
        },
      },
      {
        $addFields: {
          productCount: { $ifNull: [{ $arrayElemAt: ["$_count.n", 0] }, 0] },
        },
      },
      { $project: { _count: 0 } },
      { $sort: { name: 1 } },
    ]);

    return NextResponse.json({ categories });
  } catch (err) {
    console.error("/api/categories GET error", err);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const shopId = getShopId(req);
    const body = await req.json();

    const name = String(body?.name ?? "").trim().replace(/\s+/g, " ");
    if (!name) {
      return NextResponse.json({ error: "name required" }, { status: 400 });
    }
    const color =
      typeof body?.color === "string" && /^#[0-9a-f]{6}$/i.test(body.color)
        ? body.color
        : pickCategoryColor(name);

    // Case-insensitive lookup so the picker's "+ Create" path doesn't dupe an existing one.
    const existing = await Category.findOne({ shopId, name }).collation({
      locale: "en",
      strength: 2,
    });
    if (existing) {
      return NextResponse.json({ category: existing, alreadyExists: true });
    }

    try {
      const category = await Category.create({ shopId, name, color });
      return NextResponse.json({ category });
    } catch (err: any) {
      // Race: another request inserted the same name between findOne and create.
      // Return the now-existing record instead of bubbling a 500.
      if (err?.code === 11000) {
        const fallback = await Category.findOne({ shopId, name }).collation({
          locale: "en",
          strength: 2,
        });
        if (fallback) return NextResponse.json({ category: fallback, alreadyExists: true });
      }
      throw err;
    }
  } catch (err) {
    console.error("/api/categories POST error", err);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}
