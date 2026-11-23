"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "./TopBar";
import { AttentionDialog } from "./AttentionDialog";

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
            className={cn("hidden h-screen shrink-0 bg-sidebar lg:block", collapsed ? "w-16" : "w-64")}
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
        <main className="flex flex-1 flex-col gap-5 px-4 pb-12 pt-7 sm:px-8">{children}</main>
        <AttentionDialog />
      </div>
    </div>
  );
}