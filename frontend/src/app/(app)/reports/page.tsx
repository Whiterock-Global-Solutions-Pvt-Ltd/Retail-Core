import { redirect } from "next/navigation";

/** /reports opens the shop comparison report, as in the design. */
export default function ReportsPage() {
  redirect("/reports/shop-comparison");
}