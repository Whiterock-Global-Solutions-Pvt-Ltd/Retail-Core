/**
 * Sample promotions so the Offers & Promotions screens run before the Django API is connected.
 * Shop ids match mockShops; product ids match the stock module's sample products.
 *
 * Kept on globalThis so pages and server actions share ONE copy in memory
 * (Next.js can bundle this file twice). Changes reset when the server restarts.
 */
import type { Promotion } from "@/types/index";

const by = "Siva K.";
const none = { uses: 0, discountGiven: 0, revenue: 0 };

// prettier-ignore
const seed: Promotion[] = [
  { id: "PRM-0053", code: "AVURUDU15", name: "Avurudu Mega Sale", description: "Sinhala & Tamil New Year sale on everything.", type: "Percentage", value: 15, productIds: [], categories: [], allShops: true, shopIds: [], startDate: "2026-04-05", endDate: "2026-04-16", status: "Active", documentNames: ["avurudu-poster.pdf"], stats: { uses: 1840, discountGiven: 612400, revenue: 4082700 }, createdAt: "2026-03-20T10:00:00+05:30", createdBy: by },
  { id: "PRM-0054", code: "SOAP20", name: "Soap Saver", type: "Fixed Amount", value: 20, productIds: [], categories: ["Household"], allShops: false, shopIds: ["SHP-COL-003"], startDate: "2026-11-01", endDate: "2026-11-30", status: "Inactive", notes: "Paused — supplier price change.", documentNames: [], stats: { uses: 96, discountGiven: 1920, revenue: 13920 }, createdAt: "2026-10-28T09:30:00+05:30", createdBy: by },
  { id: "PRM-0055", code: "PUFF8", name: "Lemon Puff Buy More", type: "Percentage", value: 8, minSpend: 600, productIds: [], categories: ["Biscuits"], allShops: false, shopIds: ["SHP-GAL-002"], startDate: "2026-12-01", endDate: "2026-12-07", status: "Active", documentNames: [], stats: none, createdAt: "2026-11-12T14:00:00+05:30", createdBy: by },
  { id: "PRM-0056", code: "ANCHOR1150", name: "Milk Powder Special", type: "Special Price", value: 1150, productIds: ["PRD-0001"], categories: [], allShops: false, shopIds: ["SHP-KAN-001"], startDate: "2026-11-10", endDate: "2026-11-20", status: "Active", usageLimit: 300, documentNames: [], stats: { uses: 142, discountGiven: 12780, revenue: 163300 }, createdAt: "2026-11-08T11:15:00+05:30", createdBy: by },
  { id: "PRM-0057", code: "DEEPA12", name: "Deepavali Treats", description: "Festive discount on sweets and snacks.", type: "Percentage", value: 12, productIds: [], categories: ["Biscuits", "Packaged Food"], allShops: true, shopIds: [], startDate: "2026-10-25", endDate: "2026-11-10", status: "Active", documentNames: ["deepavali-banner.png"], stats: { uses: 612, discountGiven: 48960, revenue: 408000 }, createdAt: "2026-10-18T09:00:00+05:30", createdBy: by },
  { id: "PRM-0058", code: "COOK15", name: "Cookware Month", type: "Percentage", value: 15, productIds: [], categories: ["Cookware"], allShops: false, shopIds: ["SHP-KUR-005"], startDate: "2026-12-01", endDate: "2026-12-31", status: "Draft", documentNames: [], stats: none, createdAt: "2026-11-15T16:40:00+05:30", createdBy: by },
  { id: "PRM-0059", code: "USBC2999", name: "Charger Special", type: "Special Price", value: 2999, productIds: ["PRD-0007"], categories: [], allShops: false, shopIds: ["SHP-NEG-006"], startDate: "2026-11-20", endDate: "2026-11-27", status: "Active", usageLimit: 50, documentNames: [], stats: none, createdAt: "2026-11-14T12:00:00+05:30", createdBy: by },
  { id: "PRM-0060", code: "RICE150", name: "Rice Bag Saver", type: "Fixed Amount", value: 150, productIds: [], categories: ["Rice & Grains"], allShops: false, shopIds: ["SHP-KAN-001", "SHP-GAL-002"], startDate: "2026-11-01", endDate: "2026-11-30", status: "Active", documentNames: [], stats: { uses: 238, discountGiven: 35700, revenue: 449820 }, createdAt: "2026-10-29T10:20:00+05:30", createdBy: by },
  { id: "PRM-0061", code: "BEV10", name: "Weekend Beverages 10%", type: "Percentage", value: 10, minSpend: 1000, productIds: [], categories: ["Beverages"], allShops: true, shopIds: [], startDate: "2026-11-14", endDate: "2026-11-23", status: "Active", documentNames: ["bev10-poster.png"], stats: { uses: 315, discountGiven: 41210, revenue: 512640 }, createdAt: "2026-11-10T09:45:00+05:30", createdBy: by },
];

const store = globalThis as typeof globalThis & { __retailcoreMockPromotions?: Promotion[] };
export const mockPromotions: Promotion[] = (store.__retailcoreMockPromotions ??= seed);