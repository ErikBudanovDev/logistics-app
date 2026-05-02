import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { dbConnect } from "@/app/lib/db";
import { Category, Product, Transaction } from "@/app/lib/models";
import { getShopId } from "@/app/lib/shop";
import { normalizeSku } from "@/app/lib/format";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const shopId = getShopId(req);
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() ?? "";
    const lowStock = searchParams.get("lowStock") === "true";
    const category = searchParams.get("category")?.trim() ?? "";

    const query: Record<string, unknown> = { shopId };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { sku:  { $regex: search, $options: "i" } },
      ];
    }
    if (lowStock) {
      query.$expr = { $lte: ["$stockQty", "$lowStockThreshold"] };
    }
    if (category === "none") {
      query.categoryId = null;
    } else if (category && Types.ObjectId.isValid(category)) {
      query.categoryId = new Types.ObjectId(category);
    }

    const products = await Product.find(query).sort({ updatedAt: -1 }).limit(200).lean();
    return NextResponse.json({ products });
  } catch (err) {
    console.error("/api/products GET error", err);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const shopId = getShopId(req);
    const body = await req.json();
    const sku = body?.sku ? normalizeSku(String(body.sku)) : "";
    const name = String(body?.name ?? "").trim();
    const price = Math.max(0, Math.round(Number(body?.price ?? 0)));
    const initialQty = Math.max(0, Math.floor(Number(body?.initialQty ?? 0)));
    const lowStockThreshold = Math.max(
      0,
      Math.floor(Number(body?.lowStockThreshold ?? 3))
    );

    if (!sku || !name) {
      return NextResponse.json({ error: "sku and name required" }, { status: 400 });
    }

    // Validate categoryId belongs to this shop. Anything else (null, "", missing) → uncategorized.
    let categoryId: Types.ObjectId | null = null;
    const rawCategoryId = body?.categoryId;
    if (rawCategoryId && typeof rawCategoryId === "string" && Types.ObjectId.isValid(rawCategoryId)) {
      const owned = await Category.exists({ _id: rawCategoryId, shopId });
      if (!owned) {
        return NextResponse.json({ error: "invalid category" }, { status: 400 });
      }
      categoryId = new Types.ObjectId(rawCategoryId);
    }

    // Upsert-style: if it exists, return existing (avoid duplicate key panic on stage)
    const existing = await Product.findOne({ shopId, sku });
    if (existing) {
      return NextResponse.json({ product: existing, alreadyExists: true });
    }

    const product = await Product.create({
      shopId, sku, name, price, stockQty: initialQty, lowStockThreshold, categoryId,
    });

    if (initialQty > 0) {
      await Transaction.create({
        shopId,
        productId: product._id,
        sku: product.sku,
        productName: product.name,
        type: "IN",
        qty: initialQty,
        unitPrice: price,
        total: initialQty * price,
        at: new Date(),
      });
    }

    return NextResponse.json({ product });
  } catch (err) {
    console.error("/api/products POST error", err);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}
