import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/app/lib/db";
import { Product, Transaction } from "@/app/lib/models";
import { getShopId } from "@/app/lib/shop";
import { normalizeSku } from "@/app/lib/format";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const shopId = getShopId(req);
    const body = await req.json();

    const sku = body?.sku ? normalizeSku(String(body.sku)) : "";
    const mode = body?.mode;
    const qty = Number.isFinite(body?.qty) && body.qty > 0 ? Math.floor(body.qty) : 1;
    const price = typeof body?.price === "number" ? Math.max(0, Math.round(body.price)) : undefined;

    if (!sku || (mode !== "IN" && mode !== "OUT")) {
      return NextResponse.json({ error: "bad request" }, { status: 400 });
    }

    const product = await Product.findOne({ shopId, sku });

    // Unknown SKU
    if (!product) {
      if (mode === "OUT") {
        return NextResponse.json(
          { error: "Scan in first — this product isn't in your inventory yet." },
          { status: 422 }
        );
      }
      return NextResponse.json({ found: false, sku }, { status: 404 });
    }

    // Stock guard
    if (mode === "OUT" && product.stockQty < qty) {
      return NextResponse.json(
        { error: `Out of stock. Only ${product.stockQty} left.` },
        { status: 409 }
      );
    }

    // Mutate stock
    const delta = mode === "IN" ? qty : -qty;
    product.stockQty += delta;
    if (mode === "IN" && typeof price === "number") product.price = price;
    await product.save();

    // Append txn (snapshot price + name)
    const unitPrice = product.price;
    const txn = await Transaction.create({
      shopId,
      productId: product._id,
      sku: product.sku,
      productName: product.name,
      type: mode,
      qty,
      unitPrice,
      total: qty * unitPrice,
      at: new Date(),
    });

    return NextResponse.json({
      ok: true,
      product,
      transaction: txn,
      lowStock: product.stockQty <= product.lowStockThreshold,
    });
  } catch (err: any) {
    console.error("/api/scan error", err);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}
