"use client";

import { Suspense, useState, type ReactNode } from "react";
import { Sidebar } from "./Siderbar";
import { TopBar } from "./TopBar";

/** Sidebar + top bar + scrollable content. Used by every signed-in page. */
export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      {/*
        Sidebar uses usePathname() to highlight the active link. On URLs like
        /shops/[id] the path is only known per request, so with cacheComponents
        it must sit inside <Suspense>. The fallback is an empty dark sidebar.
      */}
      <Suspense fallback={<div aria-hidden="true" className="hidden h-screen w-64 shrink-0 bg-sidebar lg:block" />}>
        <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenuClick={() => setMenuOpen(true)} notificationCount={3} />
        <main className="flex flex-1 flex-col gap-5 px-4 pb-12 pt-7 sm:px-8">{children}</main>
      </div>
    </div>
  );
}