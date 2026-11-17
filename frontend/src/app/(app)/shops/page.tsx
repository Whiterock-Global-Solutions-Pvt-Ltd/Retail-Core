import { Suspense } from "react";
import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Button, PageHeader } from "@/components";
import { getShops } from "@/lib/shops";
import { getScope } from "@/lib/scope-server";
import { scopeShops } from "@/lib/scope";
import { ShopTable } from "./ShopTable";

export const metadata: Metadata = { title: "Shops" };

/** Server component: loads the shops (in the top-bar scope), then hands them to the client table. */
export default function ShopsPage() {
  return (
    <Suspense fallback={<p className="m-0 text-sm text-muted">Loading…</p>}>
      <ShopsPageContent />
    </Suspense>
  );
}

async function ShopsPageContent() {
  const [all, scope] = await Promise.all([getShops(), getScope()]);
  const shops = scopeShops(all, scope);

  return (
    <>
      <PageHeader
        eyebrow="Shop Management"
        title="Shops & branches"
        actions={
          <Button href="/shops/new" icon={<Plus className="size-4" aria-hidden="true" />}>
            Add new shop
          </Button>
        }
      />
      {/* key: start fresh when the scope changes */}
      <ShopTable key={`${scope.businessId}|${scope.shopId}`} initialRows={shops} />
    </>
  );
}