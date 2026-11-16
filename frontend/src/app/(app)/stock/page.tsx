import { redirect } from "next/navigation";

/** /stock opens the product list. */
export default function StockPage() {
  redirect("/stock/products");
}