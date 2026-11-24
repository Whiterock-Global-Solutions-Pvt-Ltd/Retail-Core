import Link from "next/link";

/** Shown instead of a page when the signed-in user lacks the permission. Django refuses the API call too. */
export function NoPermission({ what }: { what: string }) {
  return (
    <section className="flex flex-col items-start gap-2 rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in p-6">
      <h2 className="m-0 text-base font-semibold">You don&apos;t have permission to {what}</h2>
      <p className="m-0 text-sm text-muted">Ask a Super Admin to give your role this permission.</p>
      <Link href="/" className="text-sm font-medium text-brand">
        Back to dashboard
      </Link>
    </section>
  );
}