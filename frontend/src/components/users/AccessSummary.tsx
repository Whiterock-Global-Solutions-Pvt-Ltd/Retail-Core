import { ACCESS_MODULES, ACTION_LABELS, AREAS, perm, type Permission } from "@/lib/access";

/**
 * What a role can do, module by module: "Stock Management — Products: View, Add, Edit · Barcodes: View".
 * Modules with nothing ticked are left out. Plain markup, so server pages can use it.
 */
export function AccessSummary({ granted }: { granted: Permission[] }) {
  const rows = ACCESS_MODULES.flatMap((m) => {
    const parts = AREAS.filter((a) => a.module === m.label).flatMap((a) => {
      const actions = a.actions.filter((x) => granted.includes(perm(a.id, x)));
      if (!actions.length) return [];
      const what = actions
        .map((x) => (x === "approve" && a.approveLabel ? a.approveLabel : ACTION_LABELS[x]))
        .join(", ");
      return [a.label === m.label || AREAS.filter((x) => x.module === m.label).length === 1 ? what : `${a.label}: ${what}`];
    });
    return parts.length ? [{ module: m.label, parts }] : [];
  });

  if (!rows.length) return <p className="m-0 text-[13px] text-muted">Sign in only</p>;
  return (
    <dl className="m-0 grid gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-[180px_minmax(0,1fr)]">
      {rows.map((r) => (
        <div key={r.module} className="contents">
          <dt className="font-medium text-gray-900">{r.module}</dt>
          <dd className="m-0 text-gray-700">{r.parts.join(" · ")}</dd>
        </div>
      ))}
    </dl>
  );
}
