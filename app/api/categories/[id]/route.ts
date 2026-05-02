import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { dbConnect } from "@/app/lib/db";
import { Category, Product } from "@/app/lib/models";
import { getShopId } from "@/app/lib/shop";

export const dynamic = "force-dynamic";

function badId() {
  return NextResponse.json({ error: "bad id" }, { status: 400 });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!Types.ObjectId.isValid(params.id)) return badId();
  try {
    await dbConnect();
    const shopId = getShopId(req);
    const body = await req.json();

    const update: Record<string, unknown> = {};
    if (typeof body?.name === "string" && body.name.trim()) {
      update.name = body.name.trim().replace(/\s+/g, " ");
    }
    if (typeof body?.color === "string" && /^#[0-9a-f]{6}$/i.test(body.color)) {
      update.color = body.color;
    }

    const category = await Category.findOneAndUpdate(
      { _id: params.id, shopId },
      update,
      { new: true }
    );
    if (!category) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json({ category });
  } catch (err) {
    console.error("/api/categories/:id PATCH error", err);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!Types.ObjectId.isValid(params.id)) return badId();
  try {
    await dbConnect();
    const shopId = getShopId(req);

    // Detach from products first so we never end up with dangling refs if the delete fails.
    await Product.updateMany(
      { shopId, categoryId: params.id },
      { $set: { categoryId: null } }
    );

    const res = await Category.deleteOne({ _id: params.id, shopId });
    if (res.deletedCount === 0) {
      return NextResponse.json({ error: "not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("/api/categories/:id DELETE error", err);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}
