/**
 * Read functions for stock. Used by server components (pages).
 * They read the in-memory mock data today; swap the bodies for Django API calls later, e.g.
 *   const res = await fetch(`${process.env.API_URL}/api/products/`, { cache: "no-store" });
 *   return res.json();
 */
import type { Product, ProductBarcode, StockAdjustment, StockMovement } from "@/types/index";
import { connection } from "next/server";
import { mockStock } from "@/lib/mock/stock";

const newestFirst = <T extends { at: string }>(rows: T[]) => [...rows].sort((a, b) => b.at.localeCompare(a.at));

export async function getProducts(): Promise<Product[]> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/products/
  return [...mockStock.products];
}

export async function getProduct(id: string): Promise<Product | null> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/products/<id>/   (return null on 404)
  return mockStock.products.find((p) => p.id === id) ?? null;
}

export async function getAdjustments(): Promise<StockAdjustment[]> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/stock-adjustments/
  return newestFirst(mockStock.adjustments);
}

export async function getMovements(productId?: string): Promise<StockMovement[]> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/stock-movements/?product=<id>
  const rows = productId ? mockStock.movements.filter((m) => m.productId === productId) : mockStock.movements;
  return newestFirst(rows);
}

export async function getBarcodes(productId?: string): Promise<ProductBarcode[]> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/barcodes/?product=<id>
  const rows = productId ? mockStock.barcodes.filter((b) => b.productId === productId) : mockStock.barcodes;
  return [...rows].sort((a, b) => b.id.localeCompare(a.id));
}