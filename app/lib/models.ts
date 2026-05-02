import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const CategorySchema = new Schema(
  {
    shopId: { type: String, required: true, index: true },
    name:   { type: String, required: true, trim: true },
    color:  { type: String, default: null },                                // optional hex like "#00D4A0"
  },
  { timestamps: true }
);
// Case-insensitive uniqueness so "Drinks" and "drinks" collide.
CategorySchema.index(
  { shopId: 1, name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } }
);

const ProductSchema = new Schema(
  {
    shopId:            { type: String, required: true, index: true },
    sku:               { type: String, required: true, uppercase: true, trim: true },
    name:              { type: String, required: true, trim: true },
    price:             { type: Number, required: true, min: 0 },          // cents
    stockQty:          { type: Number, required: true, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 3, min: 0 },
    categoryId:        { type: Schema.Types.ObjectId, ref: "Category", default: null, index: true },
  },
  { timestamps: true }
);
ProductSchema.index({ shopId: 1, sku: 1 }, { unique: true });
ProductSchema.index({ shopId: 1, stockQty: 1 });

const TransactionSchema = new Schema({
  shopId:      { type: String, required: true, index: true },
  productId:   { type: Schema.Types.ObjectId, required: true, ref: "Product" },
  sku:         { type: String, required: true, uppercase: true },
  productName: { type: String, required: true },
  type:        { type: String, enum: ["IN", "OUT"], required: true },
  qty:         { type: Number, required: true, min: 1 },
  unitPrice:   { type: Number, required: true, min: 0 },                  // cents
  total:       { type: Number, required: true, min: 0 },                  // cents
  at:          { type: Date, default: Date.now, index: true },
});
TransactionSchema.index({ shopId: 1, at: -1 });
TransactionSchema.index({ shopId: 1, productId: 1, at: -1 });

export type CategoryDoc    = InferSchemaType<typeof CategorySchema>    & { _id: any };
export type ProductDoc     = InferSchemaType<typeof ProductSchema>     & { _id: any };
export type TransactionDoc = InferSchemaType<typeof TransactionSchema> & { _id: any };

export const Category: Model<CategoryDoc> =
  (models.Category as Model<CategoryDoc>) || model<CategoryDoc>("Category", CategorySchema);

export const Product: Model<ProductDoc> =
  (models.Product as Model<ProductDoc>) || model<ProductDoc>("Product", ProductSchema);

export const Transaction: Model<TransactionDoc> =
  (models.Transaction as Model<TransactionDoc>) ||
  model<TransactionDoc>("Transaction", TransactionSchema);
