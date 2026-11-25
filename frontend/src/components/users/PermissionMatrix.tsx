"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { saveRolePermissions } from "@/lib/users/actions";
import { SUPER_ADMIN_ROLE_ID, rolePermissions } from "@/lib/users";
import { ALL_PERMISSIONS } from "@/lib/access";
import { AccessTable } from "./AccessTable";
import { DeleteRoleButton } from "./UserActions";
import { UsersNav } from "./UserBits";
import type { PermissionKey, Role } from "@/types/users";

const differs = (a: PermissionKey[] = [], b: PermissionKey[] = []) =>
  a.length !== b.length || a.some((p) => !b.includes(p));

/**
 * Roles & permissions: pick a role on the left, tick what it can do in each module and sub-tab on the right.
 * Ticks for every role are kept here until "Save changes"; only the roles that changed are sent,
 * and each change is written to the audit log.
 */
export function PermissionMatrix({
  roles,
  userCounts,
  canManage,
  canAdd,
  canDelete,
}: {
  roles: Role[];
  userCounts: Record<string, number>;
  /** May change permissions */
  canManage: boolean;
  canAdd: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const saved = useMemo(() => Object.fromEntries(roles.map((r) => [r.id, rolePermissions(r)])), [roles]);
  const [grid, setGrid] = useState<Record<string, PermissionKey[]>>(saved);
  const [selectedId, setSelectedId] = useState(() => (roles.find((r) => r.id !== SUPER_ADMIN_ROLE_ID) ?? roles[0])?.id);
  const [message, setMessage] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  // New data from the server (after saving or adding a role) replaces local ticks.
  const [lastSaved, setLastSaved] = useState(saved);
  if (lastSaved !== saved) {
    setLastSaved(saved);
    setGrid(saved);
  }

  const selected = roles.find((r) => r.id === selectedId) ?? roles[0];
  const changed = roles.filter((r) => differs(saved[r.id], grid[r.id]));
  const changeCount = roles.reduce(
    (n, r) => n + ALL_PERMISSIONS.filter((p) => (saved[r.id] ?? []).includes(p) !== (grid[r.id] ?? []).includes(p)).length,
    0,
  );

  // Warn before leaving the page with unsaved ticks.
  useEffect(() => {
    if (!changeCount) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changeCount]);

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

  if (!selected) return null;
  const locked = selected.id === SUPER_ADMIN_ROLE_ID || !canManage;

  return (
    <>
    {/* The Users | Roles tabs, with this page's buttons at their right end */}
    <UsersNav
      current="roles"
      actions={
        <>
          {changeCount > 0 && (
            <span className="self-center text-[13px] font-medium text-amber-700" role="status">
              {changeCount} unsaved change{changeCount === 1 ? "" : "s"} in {changed.length} role{changed.length === 1 ? "" : "s"}
            </span>
          )}
          {canAdd && (
            <Button href="/users/roles/new" variant="secondary">
              + Add new role
            </Button>
          )}
          {canManage && changeCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setGrid(saved);
                setMessage(null);
              }}
              disabled={pending}
            >
              Discard
            </Button>
          )}
          {canManage && (
            <Button type="button" onClick={save} disabled={!changeCount || pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          )}
        </>
      }
    />
    <section className="flex flex-col rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in">
      {message && (
        <p
          role={message.tone === "err" ? "alert" : "status"}
          className={cn(
            "m-0 border-b px-4 py-2.5 text-sm",
            message.tone === "err" ? "border-red-200 bg-red-50 text-red-800" : "border-green-200 bg-green-50 text-green-800",
          )}
        >
          {message.text}
        </p>
      )}

      <div className="grid lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Roles */}
        <nav aria-label="Roles" className="border-b border-line p-2 lg:border-b-0 lg:border-r">
          <ul className="m-0 flex list-none gap-1 overflow-x-auto p-0 lg:flex-col">
            {roles.map((r) => {
              const active = r.id === selected.id;
              const count = (grid[r.id] ?? []).length;
              const users = userCounts[r.id] ?? 0;
              return (
                <li key={r.id} className="shrink-0">
                  <div
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-2.5",
                      active ? "bg-brand-soft" : "hover:bg-gray-50",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(r.id)}
                      aria-current={active ? "true" : undefined}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className={cn("flex items-center gap-1.5 text-sm", active ? "font-semibold text-ink" : "font-medium text-ink-2")}>
                        <span className="truncate">{r.name}</span>
                        {r.id === SUPER_ADMIN_ROLE_ID && <Lock className="size-3.5 shrink-0 text-muted" aria-label="Locked" />}
                        {differs(saved[r.id], grid[r.id]) && (
                          <span className="size-2 shrink-0 rounded-full bg-amber-500" title="Unsaved changes" />
                        )}
                      </span>
                      <span className="block whitespace-nowrap text-xs text-muted">
                        {r.id === SUPER_ADMIN_ROLE_ID ? "Full access" : `${count} of ${ALL_PERMISSIONS.length} permissions`} · {users}{" "}
                        user{users === 1 ? "" : "s"}
                      </span>
                    </button>
                    {canDelete && !r.system && (
                      <DeleteRoleButton
                        id={r.id}
                        name={r.name}
                        blocker={users ? "Move this role's users to another role first" : null}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* The selected role's permissions */}
        <div className="min-w-0">
          {selected.id === SUPER_ADMIN_ROLE_ID && (
            <p className="m-0 border-b border-line bg-gray-50 px-4 py-2.5 text-[13px] text-muted">
              Super Admin always has every permission. It can&apos;t be changed.
            </p>
          )}
          <AccessTable
            value={grid[selected.id] ?? []}
            saved={saved[selected.id]}
            disabled={locked}
            onChange={(next) => {
              setMessage(null);
              setGrid((g) => ({ ...g, [selected.id]: next }));
            }}
          />
        </div>
      </div>

      <p className="m-0 border-t border-line px-4 py-3 text-xs text-muted">
        Add, Edit, Delete and Approve also turn View on; turning View off clears the rest of that sub-tab. A dash means the
        sub-tab has no such action. Users only see the modules, sub-tabs and buttons their role allows. The backend checks
        every request too. Changed boxes are outlined until you save.
      </p>
    </section>
    </>
  );
}
