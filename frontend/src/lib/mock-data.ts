/**
 * Sample data so the UI runs before the Django API is connected.
 * Replace these with fetches to your REST endpoints.
 */
import type { Business, CurrentUser, Shop } from "@/types";

export const mockUser: CurrentUser = {
  id: "USR-001",
  fullName: "Siva K.",
  role: "Super Admin",
  permissions: "*",
};

export const mockBusinesses: Business[] = [
  { id: "b1", name: "Super Mart" },
  { id: "b2", name: "Fresh Grocers" },
  { id: "b3", name: "Home & Kitchen" },
  { id: "b4", name: "Mobile Hub" },
];

export const mockShops: Shop[] = [
  { id: "s1", businessId: "b1", name: "Kandy Branch" },
  { id: "s2", businessId: "b1", name: "Galle Branch" },
  { id: "s3", businessId: "b2", name: "Colombo 05" },
  { id: "s4", businessId: "b2", name: "Nugegoda" },
  { id: "s5", businessId: "b3", name: "Kurunegala" },
  { id: "s6", businessId: "b4", name: "Negombo" },
];

export interface ShopRow {
  id: string;
  code: string;
  name: string;
  business: string;
  manager: string;
  phone: string;
  opens: string;
  closes: string;
  status: "Active" | "Inactive";
  createdAt: string;
}

export const mockShopRows: ShopRow[] = [
  { id: "1", code: "SM-001", name: "Kandy Branch", business: "Super Mart", manager: "Nimal Perera", phone: "077 123 4567", opens: "8:00 AM", closes: "9:00 PM", status: "Active", createdAt: "2026-01-12" },
  { id: "2", code: "SM-002", name: "Galle Branch", business: "Super Mart", manager: "Kasun Dias", phone: "077 234 5678", opens: "8:00 AM", closes: "9:00 PM", status: "Active", createdAt: "2026-02-03" },
  { id: "3", code: "FG-001", name: "Colombo 05", business: "Fresh Grocers", manager: "Anushka Rajapaksha", phone: "071 345 6789", opens: "7:30 AM", closes: "10:00 PM", status: "Active", createdAt: "2026-02-18" },
  { id: "4", code: "FG-002", name: "Nugegoda", business: "Fresh Grocers", manager: "Tharindu Silva", phone: "071 456 7890", opens: "7:30 AM", closes: "10:00 PM", status: "Active", createdAt: "2026-03-02" },
  { id: "5", code: "HK-001", name: "Kurunegala", business: "Home & Kitchen", manager: "Sachini Mendis", phone: "076 567 8901", opens: "9:00 AM", closes: "7:00 PM", status: "Active", createdAt: "2026-03-21" },
  { id: "6", code: "MH-001", name: "Negombo", business: "Mobile Hub", manager: "Dilan Senanayake", phone: "075 789 0123", opens: "9:30 AM", closes: "8:30 PM", status: "Inactive", createdAt: "2026-05-05" },
];
