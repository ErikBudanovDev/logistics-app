import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { dbConnect } from "@/app/lib/db";
import { Category, Product, Transaction } from "@/app/lib/models";
import { getShopId } from "@/app/lib/shop";

export const dynamic = "force-dynamic";

function badId() { return NextResponse.json({ error: "bad id" }, { status: 400 }); }

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  if (!Types.ObjectId.isValid(params.id)) return badId();
  try {
    await dbConnect();
    const shopId = getShopId(req);
    const product = await Product.findOne({ _id: params.id, shopId }).lean();
    if (!product) return NextResponse.json({ error: "not found" }, { status: 404 });
    const transactions = await Transaction.find({ shopId, productId: params.id })
      .sort({ at: -1 }).limit(50).lean();
    return NextResponse.json({ product, transactions });
  } catch (err) {
    console.error("/api/products/:id GET error", err);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  if (!Types.ObjectId.isValid(params.id)) return badId();
  try {
    await dbConnect();
    const shopId = getShopId(req);
    const body = await req.json();
    const update: Record<string, unknown> = {};
    if (typeof body?.name === "string" && body.name.trim()) update.name = body.name.trim();
    if (Number.isFinite(body?.price) && body.price >= 0) update.price = Math.round(body.price);
    if (Number.isFinite(body?.lowStockThreshold) && body.lowStockThreshold >= 0) {
      update.lowStockThreshold = Math.floor(body.lowStockThreshold);
    }
    if (Number.isFinite(body?.stockQty) && body.stockQty >= 0) {
      update.stockQty = Math.floor(body.stockQty);
    }

    // categoryId: null clears it; a valid owned id sets it; missing key leaves it untouched.
    if ("categoryId" in body) {
      if (body.categoryId === null) {
        update.categoryId = null;
      } else if (typeof body.categoryId === "string" && Types.ObjectId.isValid(body.categoryId)) {
        const owned = await Category.exists({ _id: body.categoryId, shopId });
        if (!owned) return NextResponse.json({ error: "invalid category" }, { status: 400 });
        update.categoryId = new Types.ObjectId(body.categoryId);
      } else {
        return NextResponse.json({ error: "invalid category" }, { status: 400 });
      }
    }

    const product = await Product.findOneAndUpdate(
      { _id: params.id, shopId }, update, { new: true }
    );
    if (!product) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json({ product });
  } catch (err) {
    console.error("/api/products/:id PATCH error", err);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  if (!Types.ObjectId.isValid(params.id)) return badId();
  try {
    await dbConnect();
    const shopId = getShopId(req);
    const res = await Product.deleteOne({ _id: params.id, shopId });
    if (res.deletedCount === 0) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("/api/products/:id DELETE error", err);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}
