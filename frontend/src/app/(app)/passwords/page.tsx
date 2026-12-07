import { Suspense } from "react";
import type { Metadata } from "next";
import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { NoPermission } from "@/components/users/NoPermission";
import { PasswordWalletView } from "@/components/passwords/PasswordWalletView";
import { getWalletEntries } from "@/lib/passwords/data";
import { inWalletScope } from "@/lib/passwords";
import { getScope } from "@/lib/scope/server";
import { can } from "@/lib/users";
import { mockShops, mockUser } from "@/lib/mock/data";

export const metadata: Metadata = { title: "Password wallet" };

export default function PasswordWalletPage() {
  return (
    <Suspense fallback={<ListPageSkeleton label="Loading" />}>
      <PasswordWallet />
    </Suspense>
  );
}

/** Server component: loads the logins in the top-bar scope (without their passwords) for the client table. */
async function PasswordWallet() {
  // Replace mockUser with the user from your auth session; Django checks this too.
  if (!can(mockUser, "passwords.view")) return <NoPermission what="see the password wallet" />;
  const [all, scope] = await Promise.all([getWalletEntries(), getScope()]);
  const entries = all.filter((e) => inWalletScope(e, scope, mockShops));
  return <PasswordWalletView key={`${scope.businessId}|${scope.shopId}`} entries={entries} />;
}
