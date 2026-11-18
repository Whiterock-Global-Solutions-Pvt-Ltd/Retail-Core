import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { ShopForm } from "../ShopForm";

export const metadata: Metadata = { title: "Add new shop" };

export default function NewShopPage() {
  return (
    <>
      <ShopForm />
    </>
  );
}