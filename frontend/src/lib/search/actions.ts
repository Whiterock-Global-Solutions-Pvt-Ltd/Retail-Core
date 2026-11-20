"use server";

/**
 * Top-bar search across products, sales, staff, suppliers, shops and promotions,
 * limited to the current Business / Shop scope. Later this can be one Django endpoint, e.g. GET /api/search/?q=.
 */
import { getProducts } from "@/lib/stock/data";
import { getSalesRecords } from "@/lib/sales/data";
import { getStaff } from "@/lib/staff/data";
import { getSuppliers } from "@/lib/suppliers/data";
import { getShops } from "@/lib/shops/data";
import { getPromotions } from "@/lib/promotions/data";
import { getScope } from "@/lib/scope/server";
import { inScope, scopePromotions, scopeSales } from "@/lib/scope";
import { mockBusinesses, mockShops } from "@/lib/mock/data";

export interface SearchResult {
  group: "Products" | "Sales" | "Staff" | "Suppliers" | "Shops" | "Promotions";
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

const PER_GROUP = 5;

export async function searchEverything(query: string): Promise<SearchResult[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const has = (...values: (string | undefined)[]) => values.some((v) => v?.toLowerCase().includes(q));

  const [scope, products, sales, staff, suppliers, shops, promotions] = await Promise.all([
    getScope(),
    getProducts(),
    getSalesRecords(),
    getStaff(),
    getSuppliers(),
    getShops(),
    getPromotions(),
  ]);
  // Replace with the signed-in user's businesses/shops from the API.
  const [allBusinesses, allShops] = [mockBusinesses, mockShops];
  const shopName = (id: string) => allShops.find((s) => s.id === id)?.name ?? id;

  const results: SearchResult[] = [
    ...products
      .filter((p) => inScope(scope, p) && has(p.name, p.code, p.barcode, p.category))
      .slice(0, PER_GROUP)
      .map((p): SearchResult => ({
        group: "Products",
        id: p.id,
        title: p.name,
        subtitle: `${p.code} · ${shopName(p.shopId)}`,
        href: `/stock/products/${p.id}`,
      })),
    ...scopeSales(sales, scope, allShops, allBusinesses)
      .filter((s) => has(s.id, s.shop, s.biz, s.by, s.date))
      .slice(0, PER_GROUP)
      .map((s): SearchResult => ({
        group: "Sales",
        id: s.id,
        title: `${s.id} · ${s.shop}`,
        subtitle: `${s.date} · ${s.status}`,
        href: `/sales/${s.id}`,
      })),
    ...staff
      .filter((m) => inScope(scope, m) && has(m.name, m.id, m.role, m.shareCode))
      .slice(0, PER_GROUP)
      .map((m): SearchResult => ({
        group: "Staff",
        id: m.id,
        title: m.name,
        subtitle: `${m.role} · ${shopName(m.shopId)}`,
        href: `/staff/${m.id}`,
      })),
    ...suppliers
      .filter((s) => has(s.name, s.company, s.contactPerson, s.id, s.city, s.category))
      .slice(0, PER_GROUP)
      .map((s): SearchResult => ({
        group: "Suppliers",
        id: s.id,
        title: s.name,
        subtitle: `${s.category} · ${s.city}`,
        href: `/suppliers/${s.id}`,
      })),
    ...shops
      .filter((s) => inScope(scope, { businessId: s.businessId, shopId: s.id }) && has(s.name, s.code, s.business, s.city, s.manager))
      .slice(0, PER_GROUP)
      .map((s): SearchResult => ({
        group: "Shops",
        id: s.id,
        title: s.name,
        subtitle: `${s.business} · ${s.city}`,
        href: `/shops/${s.id}`,
      })),
    ...scopePromotions(promotions, scope, allShops)
      .filter((p) => has(p.name, p.code, p.id))
      .slice(0, PER_GROUP)
      .map((p): SearchResult => ({
        group: "Promotions",
        id: p.id,
        title: p.name,
        subtitle: `Code ${p.code}`,
        href: `/promotions/${p.id}`,
      })),
  ];
  return results;
}
