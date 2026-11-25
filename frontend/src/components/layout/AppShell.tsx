"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "./TopBar";
import { AttentionDialog } from "./AttentionDialog";
import { PageGuard } from "./PageGuard";

const COLLAPSED_KEY = "rc.sidebarCollapsed";

/** Sidebar + top bar + scrollable content. Used by every signed-in page. */
export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // Restore the desktop collapsed preference after mount (avoids a hydration mismatch).
  useEffect(() => {
    try {
      if (localStorage.getItem(COLLAPSED_KEY) === "1") setCollapsed(true);
    } catch {}
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, c ? "0" : "1");
      } catch {}
      return !c;
    });
  };

  return (
    <div className="flex min-h-screen">
      {/*
        Sidebar uses usePathname() to highlight the active link. On URLs like
        /shops/[id] the path is only known per request, so with cacheComponents
        it must sit inside <Suspense>. The fallback is an empty dark sidebar.
      */}
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className={cn(
              "sticky top-2 m-2 mr-0 hidden h-[calc(100vh-1rem)] shrink-0 rounded-2xl bg-gradient-to-b from-sidebar to-sidebar-2 lg:block",
              collapsed ? "w-16" : "w-60",
            )}
          />
        }
      >
        <Sidebar
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
        />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenuClick={() => setMenuOpen(true)} />
        {/* Same 8px gap as the floating sidebar and top bar, so all edges line up */}
        <main className="flex flex-1 flex-col gap-4 px-2 pb-6 pt-3">
          {/* The URL is request data (Cache Components), so the permission check sits inside <Suspense> */}
          <Suspense fallback={null}>
            <PageGuard>{children}</PageGuard>
          </Suspense>
        </main>
        <AttentionDialog />
      </div>
    </div>
  );
}