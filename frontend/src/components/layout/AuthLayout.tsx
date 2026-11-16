import type { ReactNode } from "react";

/** Two-panel layout for sign-in and first-run setup pages: dark brand panel + form. */
export function AuthLayout({ side, children }: { side: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-wrap bg-page">
      <aside className="flex flex-[1_1_380px] flex-col gap-10 bg-sidebar p-8 text-white sm:p-12">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-brand font-bold">R</span>
          <span className="text-xl font-bold">RetailCore</span>
        </div>
        {side}
      </aside>
      <main className="flex min-w-0 flex-[999_1_560px] justify-center px-4 py-12 sm:px-8">{children}</main>
    </div>
  );
}
