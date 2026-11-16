import type { Metadata } from "next";
import { PageHeader } from "@/components";
import { ShopForm } from "../ShopForm";

export const metadata: Metadata = { title: "Add new shop" };

export default function NewShopPage() {
  return (
    <>
      <PageHeader title="Add new shop" back={{ href: "/shops", label: "Back to shops" }} />
      <ShopForm />
    </>
  );
}