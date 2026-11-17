import { type BadgeTone, Pill } from "@/components/stock/StockBadge";
import type { PromotionStatus } from "@/types/index";

const TONE: Record<PromotionStatus, BadgeTone> = {
  Active: "green",
  Upcoming: "blue",
  Draft: "gray",
  Expired: "amber",
  Inactive: "red",
};

export function PromotionStatusBadge({ status }: { status: PromotionStatus }) {
  return <Pill tone={TONE[status]}>{status}</Pill>;
}