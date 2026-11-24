"use client";

import { Fragment, useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { saveRolePermissions } from "@/lib/users/actions";
import { PERMISSIONS, SUPER_ADMIN_ROLE_ID, rolePermissions } from "@/lib/users";
import { DeleteRoleButton } from "./UserActions";
import type { PermissionKey, Role } from "@/types/users";

const GROUPS = ["View & manage", "Approve", "Administration"] as const;

/**
 * The roles × permissions grid. Ticks are kept here until "Save changes";
 * only the roles that changed are sent, and each change is written to the audit log.
 */
export function PermissionMatrix({
  roles,
  userCounts,
  canManage,
}: {
  roles: Role[];
  userCounts: Record<string, number>;
  canManage: boolean;
}) {
  const router = useRouter();
  const saved = useMemo(() => Object.fromEntries(roles.map((r) => [r.id, rolePermissions(r)])), [roles]);
  const [grid, setGrid] = useState<Record<string, PermissionKey[]>>(saved);
  const [message, setMessage] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  // New data from the server (after saving or adding a role) replaces local ticks.
  useEffect(() => setGrid(saved), [saved]);

  const changed = roles.filter((r) => {
    const a = saved[r.id] ?? [];
    const b = grid[r.id] ?? [];
    return a.length !== b.length || a.some((p) => !b.includes(p));
  });
  const changeCount = roles.reduce(
    (n, r) =>
      n + PERMISSIONS.filter((p) => (saved[r.id] ?? []).includes(p.key) !== (grid[r.id] ?? []).includes(p.key)).length,
    0,
  );

  // Warn before leaving the page with unsaved ticks.
  useEffect(() => {
    if (!changeCount) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changeCount]);

  const toggle = (roleId: string, key: PermissionKey) => {
    setMessage(null);
    setGrid((g) => {
      const list = g[roleId] ?? [];
      return { ...g, [roleId]: list.includes(key) ? list.filter((p) => p !== key) : [...list, key] };
    });
  };

  const save = () =>
    startTransition(async () => {
      const result = await saveRolePermissions(Object.fromEntries(changed.map((r) => [r.id, grid[r.id] ?? []])));
      if (!result.ok) {
        setMessage({ tone: "err", text: result.error });
        return;
      }
      setMessage({
        tone: "ok",
        text: `Saved. ${changeCount} change${changeCount === 1 ? "" : "s"} recorded in the audit log.`,
      });
      router.refresh();
    });

  return (
    <section className="flex flex-col rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
        <div>
          <h2 className="m-0 text-base font-semibold">Permission matrix</h2>
          <p className="m-0 text-[13px] text-muted">
            {changeCount
              ? `${changeCount} unsaved change${changeCount === 1 ? "" : "s"}`
              : "Tick what each role can do. Changes apply the next time those users load a page."}
          </p>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            <Button href="/users/roles/new" variant="secondary">
              + Add new role
            </Button>
            {changeCount > 0 && (
              <Button type="button" variant="ghost" onClick={() => setGrid(saved)} disabled={pending}>
                Discard
              </Button>
            )}
            <Button type="button" onClick={save} disabled={!changeCount || pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        )}
      </div>

      {message && (
        <p
          role={message.tone === "err" ? "alert" : "status"}
          className={cn(
            "m-0 border-b px-4 py-2.5 text-sm",
            message.tone === "err"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-green-200 bg-green-50 text-green-800",
          )}
        >
          {message.text}
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-sm">
          <thead>
            <tr className="bg-gray-50 text-xs text-muted">
              <th
                scope="col"
                className="sticky left-0 z-10 bg-gray-50 px-4 py-3 text-left font-semibold uppercase tracking-wide"
              >
                Permission
              </th>
              {roles.map((r) => (
                <th key={r.id} scope="col" className="px-2 py-3 text-center align-bottom font-semibold">
                  <span className="block text-[13px] text-gray-900">{r.name}</span>
                  <span className="mt-0.5 flex items-center justify-center gap-1 font-normal">
                    <Link href={`/users?role=${r.id}`} className="text-muted no-underline hover:underline">
                      {userCounts[r.id] ?? 0} user{(userCounts[r.id] ?? 0) === 1 ? "" : "s"}
                    </Link>
                    {canManage && !r.system && (
                      <DeleteRoleButton
                        id={r.id}
                        name={r.name}
                        blocker={userCounts[r.id] ? "Move this role's users to another role first" : null}
                      />
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {GROUPS.map((group) => (
              <Fragment key={group}>
                <tr className="border-t border-line bg-gray-50/60">
                  <th
                    colSpan={roles.length + 1}
                    scope="colgroup"
                    className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted"
                  >
                    {group}
                  </th>
                </tr>
                {PERMISSIONS.filter((p) => p.group === group).map((p) => (
                  <tr key={p.key} className="border-t border-gray-100 hover:bg-gray-50/60">
                    <th scope="row" className="sticky left-0 bg-surface px-4 py-2.5 text-left font-medium">
                      {p.label}
                    </th>
                    {roles.map((r) => {
                      const locked = r.id === SUPER_ADMIN_ROLE_ID || !canManage;
                      const on = (grid[r.id] ?? []).includes(p.key);
                      const dirty = on !== (saved[r.id] ?? []).includes(p.key);
                      return (
                        <td key={r.id} className={cn("px-2 py-2.5 text-center", dirty && "bg-amber-50")}>
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-brand"
                            checked={on}
                            disabled={locked}
                            onChange={() => toggle(r.id, p.key)}
                            aria-label={`${p.label} – ${r.name}`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <p className="m-0 border-t border-line px-4 py-3 text-xs text-muted">
        Super Admin always has full access. Permissions are enforced on the backend, not only hidden in the menu.
        Changed boxes are highlighted until you save.
      </p>
    </section>
  );
}