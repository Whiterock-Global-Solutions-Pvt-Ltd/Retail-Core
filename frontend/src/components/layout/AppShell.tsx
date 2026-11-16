"use client";

import { useState, type ReactNode } from "react";
import { Sidebar } from "./Siderbar";
import { TopBar } from "./TopBar";

/** Sidebar + top bar + scrollable content. Used by every signed-in page. */
export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenuClick={() => setMenuOpen(true)} notificationCount={3} />
        <main className="flex flex-1 flex-col gap-5 px-4 pb-12 pt-7 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
