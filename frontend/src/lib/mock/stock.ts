/**
 * Sample stock data so the Stock screens run before the Django API is connected.
 * Shop/business ids match mockShops / mockBusinesses.
 *
 * Kept on globalThis so pages and server actions share ONE copy in memory
 * (Next.js can bundle this file twice). Changes reset when the server restarts.
 */
import type { Product, ProductBarcode, StockAdjustment, StockMovement } from "@/types/index";

const created = "2026-10-01T09:00:00+05:30";

// prettier-ignore
const products: Product[] = [
  { id: "PRD-0001", code: "SM-DRY-0001", name: "Anchor Full Cream Milk Powder 400g", category: "Dairy", unit: "Packet", barcode: "4792081010011", purchasePrice: 1050, sellingPrice: 1240, reorderLevel: 30, quantity: 86, businessId: "b1", shopId: "SHP-KAN-001", active: true, createdAt: created, createdBy: "Saman K." },
  { id: "PRD-0002", code: "SM-RIC-0002", name: "Keeri Samba Rice 5kg", category: "Rice & Grains", unit: "Bag", barcode: "RC-SM-000412", purchasePrice: 1620, sellingPrice: 1890, reorderLevel: 25, quantity: 18, businessId: "b1", shopId: "SHP-KAN-001", active: true, createdAt: created, createdBy: "Saman K." },
  { id: "PRD-0003", code: "SM-BEV-0003", name: "Elephant House Ginger Beer 1.5L", category: "Beverages", unit: "Bottle", barcode: "4791002004566", purchasePrice: 340, sellingPrice: 420, reorderLevel: 24, quantity: 0, businessId: "b1", shopId: "SHP-GAL-002", active: true, createdAt: created, createdBy: "Ishara W." },
  { id: "PRD-0004", code: "FG-HHD-0004", name: "Sunlight Soap 110g", category: "Household", unit: "Piece", barcode: "4792037000110", purchasePrice: 118, sellingPrice: 145, reorderLevel: 60, quantity: 240, businessId: "b2", shopId: "SHP-COL-003", active: true, createdAt: created, createdBy: "Saman K." },
  { id: "PRD-0005", code: "FG-PKF-0005", name: "Prima Kottu Mee 80g", category: "Packaged Food", unit: "Packet", barcode: "4791034060028", purchasePrice: 105, sellingPrice: 130, reorderLevel: 60, quantity: 60, businessId: "b2", shopId: "SHP-NUG-004", active: true, createdAt: created, createdBy: "Saman K." },
  { id: "PRD-0006", code: "HK-CKW-0006", name: "Non-stick Frying Pan 26cm", category: "Cookware", unit: "Piece", barcode: "RC-HK-000214", purchasePrice: 3400, sellingPrice: 4750, reorderLevel: 5, quantity: 12, businessId: "b3", shopId: "SHP-KUR-005", active: true, createdAt: created, createdBy: "Sachini M." },
  { id: "PRD-0007", code: "MH-ACC-0007", name: "USB-C Fast Charger 25W", category: "Accessories", unit: "Piece", barcode: "RC-MH-000088", purchasePrice: 2100, sellingPrice: 3250, reorderLevel: 10, quantity: 3, businessId: "b4", shopId: "SHP-NEG-006", active: true, createdAt: created, createdBy: "Dilan S." },
  { id: "PRD-0008", code: "SM-BIS-0008", name: "Munchee Lemon Puff 200g", category: "Biscuits", unit: "Packet", barcode: "4792024010238", purchasePrice: 255, sellingPrice: 310, reorderLevel: 48, quantity: 144, businessId: "b1", shopId: "SHP-GAL-002", active: true, createdAt: created, createdBy: "Ishara W." },
  { id: "PRD-0009", code: "FG-DRY-0009", name: "Highland Fresh Milk 1L", category: "Dairy", unit: "Bottle", barcode: "4796015300117", purchasePrice: 420, sellingPrice: 495, reorderLevel: 40, quantity: 32, businessId: "b2", shopId: "SHP-COL-003", active: true, createdAt: created, createdBy: "Anushka R." },
  { id: "PRD-0010", code: "SM-RIC-0010", name: "Basmati Rice 1kg", category: "Rice & Grains", unit: "Packet", purchasePrice: 690, sellingPrice: 820, reorderLevel: 20, quantity: 75, businessId: "b1", shopId: "SHP-GAL-002", active: false, createdAt: created, createdBy: "Ishara W." },
];

// prettier-ignore
const adjustments: StockAdjustment[] = [
  { id: "ADJ-2287", at: "2026-11-15T11:30:00+05:30", productId: "PRD-0005", shopId: "SHP-NUG-004", type: "Stock In", previous: 12, change: 48, newQuantity: 60, reason: "Purchase received", reference: "PO-0927", by: "Saman K." },
  { id: "ADJ-2288", at: "2026-11-15T16:05:00+05:30", productId: "PRD-0007", shopId: "SHP-NEG-006", type: "Stock Out", previous: 5, change: -2, newQuantity: 3, reason: "Transfer", reference: "TRF-0112", notes: "Sent to Kandy City Mart", by: "Dilan S." },
  { id: "ADJ-2289", at: "2026-11-15T18:20:00+05:30", productId: "PRD-0004", shopId: "SHP-COL-003", type: "Correction", previous: 236, change: 4, newQuantity: 240, reason: "Stock count", by: "Saman K." },
  { id: "ADJ-2290", at: "2026-11-16T09:15:00+05:30", productId: "PRD-0003", shopId: "SHP-GAL-002", type: "Stock Out", previous: 6, change: -6, newQuantity: 0, reason: "Damaged", notes: "Damaged in transit", by: "Ishara W." },
  { id: "ADJ-2291", at: "2026-11-16T10:42:00+05:30", productId: "PRD-0002", shopId: "SHP-KAN-001", type: "Stock In", previous: 8, change: 10, newQuantity: 18, reason: "Purchase received", reference: "PO-0931", by: "Saman K." },
];

// prettier-ignore
const movements: StockMovement[] = [
  { id: "MOV-88207", at: "2026-11-15T11:30:00+05:30", productId: "PRD-0005", shopId: "SHP-NUG-004", type: "Purchase", previous: 12, change: 48, newQuantity: 60, reference: "PO-0927", by: "Saman K." },
  { id: "MOV-88208", at: "2026-11-15T16:05:00+05:30", productId: "PRD-0007", shopId: "SHP-NEG-006", type: "Transfer", previous: 5, change: -2, newQuantity: 3, reference: "TRF-0112", by: "Dilan S." },
  { id: "MOV-88209", at: "2026-11-15T17:48:00+05:30", productId: "PRD-0006", shopId: "SHP-KUR-005", type: "Sale", previous: 14, change: -2, newQuantity: 12, reference: "SR-KUR-10478", by: "System" },
  { id: "MOV-88210", at: "2026-11-15T18:20:00+05:30", productId: "PRD-0004", shopId: "SHP-COL-003", type: "Adjustment", previous: 236, change: 4, newQuantity: 240, reference: "ADJ-2289", by: "Saman K." },
  { id: "MOV-88211", at: "2026-11-16T09:15:00+05:30", productId: "PRD-0003", shopId: "SHP-GAL-002", type: "Adjustment", previous: 6, change: -6, newQuantity: 0, reference: "ADJ-2290", by: "Ishara W." },
  { id: "MOV-88212", at: "2026-11-16T10:30:00+05:30", productId: "PRD-0001", shopId: "SHP-KAN-001", type: "Sale", previous: 92, change: -6, newQuantity: 86, reference: "SR-KAN-10482", by: "System" },
  { id: "MOV-88213", at: "2026-11-16T10:42:00+05:30", productId: "PRD-0002", shopId: "SHP-KAN-001", type: "Purchase", previous: 8, change: 10, newQuantity: 18, reference: "PO-0931", by: "Saman K." },
];

// prettier-ignore
const barcodes: ProductBarcode[] = [
  { id: "BC-0403", value: "4791002004566", productId: "PRD-0003", format: "EAN-13", source: "Existing", primary: true, active: true, createdAt: created },
  { id: "BC-0404", value: "4791034060028", productId: "PRD-0005", format: "EAN-13", source: "Existing", primary: true, active: true, createdAt: created },
  { id: "BC-0405", value: "RC-MH-000088", productId: "PRD-0007", format: "Code 128", source: "Generated", primary: true, active: true, createdAt: created },
  { id: "BC-0406", value: "4792024010238", productId: "PRD-0008", format: "EAN-13", source: "Existing", primary: true, active: true, createdAt: created },
  { id: "BC-0407", value: "4796015300117", productId: "PRD-0009", format: "EAN-13", source: "Existing", primary: true, active: true, createdAt: created },
  { id: "BC-0408", value: "4792037000103", productId: "PRD-0004", format: "EAN-13", source: "Existing", primary: false, active: false, createdAt: created },
  { id: "BC-0409", value: "4792037000110", productId: "PRD-0004", format: "EAN-13", source: "Existing", primary: true, active: true, createdAt: created },
  { id: "BC-0410", value: "RC-HK-000214", productId: "PRD-0006", format: "Code 128", source: "Generated", primary: true, active: true, createdAt: created },
  { id: "BC-0411", value: "4792081010011", productId: "PRD-0001", format: "EAN-13", source: "Existing", primary: true, active: true, createdAt: created },
  { id: "BC-0412", value: "RC-SM-000412", productId: "PRD-0002", format: "Code 128", source: "Generated", primary: true, active: true, createdAt: created },
];

export interface StockStore {
  products: Product[];
  adjustments: StockAdjustment[];
  movements: StockMovement[];
  barcodes: ProductBarcode[];
}

const store = globalThis as typeof globalThis & { __retailcoreMockStock?: StockStore };
export const mockStock: StockStore = (store.__retailcoreMockStock ??= { products, adjustments, movements, barcodes });