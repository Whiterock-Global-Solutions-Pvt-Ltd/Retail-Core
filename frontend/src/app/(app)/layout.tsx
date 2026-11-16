import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AppProvider } from "@/components/providers/AppProvider";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock-data";

/** Wraps every signed-in page in the user/scope context plus the sidebar + top bar. */
export default function AppLayout({ children }: { children: ReactNode }) {
  // TODO: replace mock data with the signed-in user and their businesses/shops from the API.
  return (
    <AppProvider user={mockUser} businesses={mockBusinesses} shops={mockShops}>
      <AppShell>{children}</AppShell>
    </AppProvider>
  );
}
