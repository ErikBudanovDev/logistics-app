import type { NextRequest } from "next/server";

export const DEFAULT_SHOP_ID = "demo-shop";

export function getShopId(_req?: NextRequest): string {
  // Single-tenant demo. Replace with real auth (e.g. Clerk userId) later.
  return DEFAULT_SHOP_ID;
}
