import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AppProvider } from "@/components/providers/AppProvider";
import { getScope } from "@/lib/scope/server";
import { getNotifications } from "@/lib/notifications";
import { mockBusinesses, mockShops, mockUser } from "@/lib/mock/data";
import { mockSettings } from "@/lib/mock/settings";

/** Wraps every signed-in page in the user/scope context plus the sidebar + top bar. */
export default function AppLayout({ children }: { children: ReactNode }) {
  // The scope cookie is read per request, so (with Cache Components) the shell sits inside <Suspense>.
  return (
    <Suspense fallback={<ShellPlaceholder />}>
      <ScopedApp>{children}</ScopedApp>
    </Suspense>
  );
}

async function ScopedApp({ children }: { children: ReactNode }) {
  // TODO: replace mock data with the signed-in user and their businesses/shops from the API.
  const [businesses, shops] = [mockBusinesses, mockShops];
  const scope = await getScope();
  const notifications = await getNotifications(scope, shops, businesses);

  return (
    <AppProvider user={mockUser} businesses={businesses} shops={shops} initialScope={scope} notifications={notifications}
      alertSound={mockSettings.alertSound}
    >
      <AppShell>{children}</AppShell>
    </AppProvider>
  );
}

/** Empty sidebar + top bar shown for the moment before the shell streams in. */
function ShellPlaceholder() {
  return (
    <div aria-hidden="true" className="flex min-h-screen">
      <div className="hidden h-screen w-64 shrink-0 bg-sidebar lg:block" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="min-h-16 border-b border-line bg-surface" />
      </div>
    </div>
  );
}
