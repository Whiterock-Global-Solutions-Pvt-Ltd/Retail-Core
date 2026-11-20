/**
 * Read functions for promotions. Used by server components (pages).
 * They read the in-memory mock data today; swap the bodies for Django API calls later, e.g.
 *   const res = await fetch(`${process.env.API_URL}/api/promotions/`, { cache: "no-store" });
 *   return res.json();
 */
import type { Promotion } from "@/types/index";
import { connection } from "next/server";
import { mockPromotions } from "@/lib/mock/promotions";

export async function getPromotions(): Promise<Promotion[]> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/promotions/
  return [...mockPromotions].sort((a, b) => b.id.localeCompare(a.id));
}

export async function getPromotion(id: string): Promise<Promotion | null> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/promotions/<id>/   (return null on 404)
  return mockPromotions.find((p) => p.id === id) ?? null;
}
