/**
 * In-memory Property Management data. Shop ids match mockShops (SHP-KAN-001…SHP-NEG-006).
 * Replace with GET /api/property/assets/, /maintenance/, /waste-collections/, /licences/.
 */
import type { MaintenanceRequest, PropertyAsset, PropertyLicence, WasteCollection } from "@/types/property";

const assets: PropertyAsset[] = [
  { id: "AST-0001", businessId: "b1", shopId: "SHP-KAN-001", name: "Main floor air conditioning", type: "HVAC", location: "Ground floor, sales area", assignedTo: "Cool Tech Engineering", contact: "081 222 3344", serialNumber: "DK-FTKF-88210", warrantyExpiry: "2027-03-31", status: "Operational", documents: [{ name: "hvac_manual.pdf", sizeKb: 2310 }, { name: "hvac_warranty.pdf", sizeKb: 410 }], createdAt: "2026-02-10T09:30:00+05:30", createdBy: "Siva K." },
  { id: "AST-0002", businessId: "b1", shopId: "SHP-KAN-001", name: "Walk-in chiller", type: "Refrigeration", location: "Back store", assignedTo: "Nimal Perera", contact: "077 123 4567", serialNumber: "WC-2290-K", warrantyExpiry: "2026-12-15", status: "Needs repair", notes: "Door seal worn, temperature drifts above 5°C in the afternoon.", documents: [{ name: "chiller_service_log.pdf", sizeKb: 180 }], createdAt: "2026-02-10T09:45:00+05:30", createdBy: "Siva K." },
  { id: "AST-0003", businessId: "b1", shopId: "SHP-GAL-002", name: "Fire alarm & sprinkler system", type: "Fire safety", location: "Whole building", assignedTo: "Southern Fire Services", contact: "091 223 4455", status: "Operational", documents: [{ name: "fire_cert_2026.pdf", sizeKb: 620 }], createdAt: "2026-03-01T11:00:00+05:30", createdBy: "Siva K." },
  { id: "AST-0004", businessId: "b2", shopId: "SHP-COL-003", name: "Standby generator 60 kVA", type: "Generator", location: "Car park, rear", assignedTo: "Anushka Rajapaksha", contact: "071 345 6789", serialNumber: "CAT-60-55102", warrantyExpiry: "2028-06-30", status: "Operational", notes: "Run test every Monday at 7:00 AM.", documents: [{ name: "generator_manual.pdf", sizeKb: 5120 }], createdAt: "2026-03-05T08:20:00+05:30", createdBy: "Siva K." },
  { id: "AST-0005", businessId: "b2", shopId: "SHP-COL-003", name: "Display freezers (row of 6)", type: "Refrigeration", location: "Aisle 4, frozen foods", assignedTo: "Frost Lanka (Pvt) Ltd", contact: "011 258 7744", status: "Operational", documents: [], createdAt: "2026-03-05T08:40:00+05:30", createdBy: "Siva K." },
  { id: "AST-0006", businessId: "b2", shopId: "SHP-NUG-004", name: "CCTV system (16 cameras)", type: "Security / CCTV", location: "Whole shop + car park", assignedTo: "Tharindu Silva", contact: "071 456 7890", warrantyExpiry: "2026-11-30", status: "Operational", documents: [{ name: "cctv_layout.png", sizeKb: 940 }], createdAt: "2026-04-12T10:15:00+05:30", createdBy: "Siva K." },
  { id: "AST-0007", businessId: "b3", shopId: "SHP-KUR-005", name: "Goods lift", type: "Lift / escalator", location: "Warehouse to first floor", assignedTo: "Otis Elevator Lanka", contact: "011 230 1100", serialNumber: "OT-GL-7734", status: "Out of service", notes: "Waiting for a replacement motor.", documents: [{ name: "lift_safety_cert.pdf", sizeKb: 350 }], createdAt: "2026-04-20T14:00:00+05:30", createdBy: "Siva K." },
  { id: "AST-0008", businessId: "b4", shopId: "SHP-NEG-006", name: "Shop front signboard (LED)", type: "Electrical", location: "Shop front", status: "Retired", notes: "Removed during the renovation.", documents: [], createdAt: "2026-05-10T09:00:00+05:30", createdBy: "Siva K." },
];

const maintenance: MaintenanceRequest[] = [
  { id: "MNT-0001", businessId: "b1", shopId: "SHP-KAN-001", date: "2026-11-24", issue: "Chiller not holding temperature", assetId: "AST-0002", priority: "Urgent", technician: "Cool Tech Engineering", status: "In progress", notes: "Dairy moved to the display fridges for now.", reportedBy: "Nimal Perera", createdAt: "2026-11-24T08:15:00+05:30" },
  { id: "MNT-0002", businessId: "b1", shopId: "SHP-KAN-001", date: "2026-11-22", issue: "Flickering lights at checkout 3", location: "Checkout 3", priority: "Medium", status: "Pending", reportedBy: "Nimal Perera", createdAt: "2026-11-22T17:40:00+05:30" },
  { id: "MNT-0003", businessId: "b1", shopId: "SHP-GAL-002", date: "2026-11-18", issue: "Leak in staff toilet", location: "Staff toilet, first floor", priority: "Medium", technician: "Ruwan (plumber)", cost: 6500, status: "Completed", completedOn: "2026-11-19", reportedBy: "Kasun Dias", createdAt: "2026-11-18T10:05:00+05:30" },
  { id: "MNT-0004", businessId: "b2", shopId: "SHP-COL-003", date: "2026-11-20", issue: "Generator annual service", assetId: "AST-0004", priority: "Low", technician: "Caterpillar Lanka", cost: 42000, status: "Completed", completedOn: "2026-11-21", reportedBy: "Anushka Rajapaksha", createdAt: "2026-11-20T09:00:00+05:30" },
  { id: "MNT-0005", businessId: "b3", shopId: "SHP-KUR-005", date: "2026-11-10", issue: "Goods lift motor failure", assetId: "AST-0007", priority: "Urgent", technician: "Otis Elevator Lanka", cost: 385000, status: "In progress", notes: "Motor ordered, arriving early December.", reportedBy: "Sachini Mendis", createdAt: "2026-11-10T11:30:00+05:30" },
  { id: "MNT-0006", businessId: "b2", shopId: "SHP-NUG-004", date: "2026-11-23", issue: "Car park camera 12 offline", assetId: "AST-0006", priority: "Medium", status: "Pending", reportedBy: "Tharindu Silva", createdAt: "2026-11-23T19:10:00+05:30" },
];

const waste: WasteCollection[] = [
  { id: "WST-0001", businessId: "b1", shopId: "SHP-KAN-001", date: "2026-11-27", wasteType: "General", collector: "Kandy Municipal Council", contactName: "Nimal Perera", phone: "077 123 4567", address: "Rear service entrance, 45 Peradeniya Road", status: "Scheduled", createdBy: "Siva K.", createdAt: "2026-11-20T09:00:00+05:30" },
  { id: "WST-0002", businessId: "b1", shopId: "SHP-KAN-001", date: "2026-11-20", wasteType: "Recycling", collector: "Neptune Recyclers", contactName: "Nimal Perera", phone: "077 123 4567", address: "Rear service entrance, 45 Peradeniya Road", status: "Collected", notes: "Cardboard and plastic crates.", createdBy: "Siva K.", createdAt: "2026-11-15T09:00:00+05:30" },
  { id: "WST-0003", businessId: "b2", shopId: "SHP-COL-003", date: "2026-11-26", wasteType: "Food / organic", collector: "Colombo Municipal Council", contactName: "Anushka Rajapaksha", phone: "071 345 6789", address: "Loading bay, 88 Havelock Road", status: "Scheduled", notes: "Expired produce, about 12 bins.", createdBy: "Siva K.", createdAt: "2026-11-21T08:30:00+05:30" },
  { id: "WST-0004", businessId: "b2", shopId: "SHP-NUG-004", date: "2026-11-21", wasteType: "General", collector: "Kotte Municipal Council", contactName: "Tharindu Silva", phone: "071 456 7890", address: "Side lane, 150 High Level Road", status: "Missed", notes: "Truck did not come. Call the council.", createdBy: "Siva K.", createdAt: "2026-11-17T12:00:00+05:30" },
  { id: "WST-0005", businessId: "b3", shopId: "SHP-KUR-005", date: "2026-12-02", wasteType: "Bulky items", collector: "Wayamba Waste Solutions", contactName: "Sachini Mendis", phone: "076 567 8901", address: "Warehouse gate, 21 Colombo Road", status: "Scheduled", notes: "Old shelving and two broken display units.", createdBy: "Siva K.", createdAt: "2026-11-22T15:20:00+05:30" },
];

const licences: PropertyLicence[] = [
  { id: "LIC-0001", businessId: "b1", shopId: "SHP-KAN-001", type: "Trade licence", licenceNumber: "KMC/TL/2026/4471", authority: "Kandy Municipal Council", issueDate: "2026-01-01", expiryDate: "2026-12-31", status: "Active", documents: [{ name: "trade_licence_2026.pdf", sizeKb: 520 }], createdBy: "Siva K.", createdAt: "2026-01-05T10:00:00+05:30" },
  { id: "LIC-0002", businessId: "b1", shopId: "SHP-KAN-001", type: "Fire safety certificate", licenceNumber: "FS-KDY-0921", authority: "Kandy Fire Brigade", issueDate: "2025-12-10", expiryDate: "2026-12-09", status: "Active", documents: [{ name: "fire_certificate.pdf", sizeKb: 310 }], createdBy: "Siva K.", createdAt: "2026-01-05T10:10:00+05:30" },
  { id: "LIC-0003", businessId: "b1", shopId: "SHP-GAL-002", type: "Trade licence", licenceNumber: "GMC/TL/2026/1180", authority: "Galle Municipal Council", issueDate: "2026-04-01", expiryDate: "2027-03-31", status: "Active", documents: [], createdBy: "Siva K.", createdAt: "2026-04-03T09:00:00+05:30" },
  { id: "LIC-0004", businessId: "b2", shopId: "SHP-COL-003", type: "Food handling licence", licenceNumber: "PHI-COL-55023", authority: "Colombo Public Health Dept", issueDate: "2025-11-01", expiryDate: "2026-10-31", status: "Active", notes: "Renewal inspection booked.", documents: [{ name: "food_licence_2025.pdf", sizeKb: 270 }], createdBy: "Siva K.", createdAt: "2025-11-04T11:00:00+05:30" },
  { id: "LIC-0005", businessId: "b2", shopId: "SHP-NUG-004", type: "Signboard / advertising permit", authority: "Kotte Municipal Council", issueDate: "2026-11-15", expiryDate: "2027-11-14", status: "Pending", notes: "Application submitted, waiting for approval.", documents: [], createdBy: "Siva K.", createdAt: "2026-11-15T14:00:00+05:30" },
  { id: "LIC-0006", businessId: "b3", shopId: "SHP-KUR-005", type: "Environmental protection licence", licenceNumber: "CEA/EPL/NW/3382", authority: "Central Environmental Authority", issueDate: "2025-06-01", expiryDate: "2028-05-31", status: "Active", documents: [{ name: "epl_certificate.pdf", sizeKb: 880 }], createdBy: "Siva K.", createdAt: "2025-06-04T09:30:00+05:30" },
];

interface PropertyStore {
  assets: PropertyAsset[];
  maintenance: MaintenanceRequest[];
  waste: WasteCollection[];
  licences: PropertyLicence[];
}

/**
 * Kept on globalThis so pages and server actions share ONE copy, and changes survive hot reloads.
 * Restarting the dev server resets it to the sample data.
 */
const holder = globalThis as typeof globalThis & { __retailcorePropertyStore?: PropertyStore };

export const propertyStore: PropertyStore = (holder.__retailcorePropertyStore ??= { assets, maintenance, waste, licences });
