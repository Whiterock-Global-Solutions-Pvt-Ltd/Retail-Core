import type { ReactNode } from "react";

/** Two-panel layout for sign-in and first-run setup pages: dark brand panel + form. */
export function AuthLayout({ side, children }: { side: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-wrap bg-page">
      <aside className="flex flex-[1_1_380px] flex-col gap-10 bg-gradient-to-b from-sidebar to-sidebar-2 p-8 text-white sm:p-12">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-sidebar-accent to-brand-5 font-bold text-sidebar shadow-md shadow-black/30">R</span>
          <span className="text-xl font-bold">RetailCore</span>
        </div>
        {side}
      </aside>
      <main className="flex min-w-0 flex-[999_1_560px] justify-center px-4 py-12 sm:px-8">{children}</main>
    </div>
  );
}
