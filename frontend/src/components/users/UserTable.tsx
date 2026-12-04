"use client";

import { CardField } from "@/components/ui/CardField";
import { useMemo, useState } from "react";
import Link from "next/link";
import { rowLinkClass, useRowLink } from "@/components/ui/useRowLink";
import { cn } from "@/lib/utils";
import { buildLookup, formatDateTime } from "@/lib/stock";
import { SUPER_ADMIN_ROLE_ID, USER_PAGE_SIZE, USER_STATUSES, accessLabel, deleteBlocker } from "@/lib/users";
import {
  EmptyRow,
  FilterSelect,
  HeadRow,
  IconLink,
  Pager,
  PencilIcon,
  SearchInput,
  Th,
  paginate,
} from "@/components/stock/table-parts";
import { UserStatusBadge } from "./UserBits";
import { DeleteUserButton } from "./UserActions";
import type { Business, Shop } from "@/types";
import type { AppUser, Role } from "@/types/users";

import { useApp } from "@/components/providers/AppProvider";
export function UserTable({
  users,
  roles,
  businesses,
  shops,
  actorId,
  canManage,
  initialRole = "",
}: {
  users: AppUser[];
  roles: Role[];
  businesses: Business[];
  shops: Shop[];
  actorId: string;
  canManage: boolean;
  initialRole?: string;
}) {
  const openRow = useRowLink();
  const lookup = useMemo(() => buildLookup(businesses, shops), [businesses, shops]);
  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? "—";
  const [query, setQuery] = useState("");
  const [role, setRole] = useState(initialRole);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter(
      (u) =>
        (!role || u.roleId === role) &&
        (!status || u.status === status) &&
        (!q || [u.fullName, u.email, u.username, u.id, u.phone].some((v) => v.toLowerCase().includes(q))),
    );
  }, [users, query, role, status]);

  const { slice, pages, current, summary } = paginate(filtered, page, USER_PAGE_SIZE, "users");
  const filtering = query || role || status;
  const reset = (fn: () => void) => {
    fn();
    setPage(1);
  };

  return (
    <section className="flex flex-col rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in">
      <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
        <SearchInput
          value={query}
          onChange={(v) => reset(() => setQuery(v))}
          placeholder="Search name, email or username"
        />
        <FilterSelect
          label="Role"
          value={role}
          onChange={(v) => reset(() => setRole(v))}
          options={[{ value: "", label: "All" }, ...roles.map((r) => ({ value: r.id, label: r.name }))]}
        />
        <FilterSelect
          label="Status"
          value={status}
          onChange={(v) => reset(() => setStatus(v))}
          options={[{ value: "", label: "All" }, ...USER_STATUSES.map((s) => ({ value: s, label: s }))]}
        />
        {filtering && (
          <button
            type="button"
            onClick={() =>
              reset(() => {
                setQuery("");
                setRole("");
                setStatus("");
              })
            }
            className="h-10 border-0 bg-transparent px-3 text-sm font-medium text-brand"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Wide screens: compact table. Related details are stacked in one cell so it fits without sideways scrolling. */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse text-sm tabular-nums">
          <thead>
            <HeadRow>
              <Th>User</Th>
              <Th>Contact</Th>
              <Th>Role / access</Th>
              <Th>Status</Th>
              <Th>Last login</Th>
              <Th right>Actions</Th>
            </HeadRow>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <EmptyRow colSpan={6}>{filtering ? "No users match these filters." : "No users yet."}</EmptyRow>
            ) : (
              slice.map((u) => (
                <tr key={u.id} onClick={(e) => openRow(e, `/users/${u.id}`)} className={cn("border-t border-gray-100 align-top transition-colors hover:bg-brand-soft/50", rowLinkClass)}>
                  <td className="px-3.5 py-3 [overflow-wrap:anywhere]">
                    <UserName u={u} isMe={u.id === actorId} />
                  </td>
                  <td className="px-3.5 py-3">
                    <div className="whitespace-nowrap">{u.phone}</div>
                    <div className="text-xs text-muted">@{u.username}</div>
                  </td>
                  <td className="px-3.5 py-3">
                    <div className={cn("whitespace-nowrap", u.roleId === SUPER_ADMIN_ROLE_ID && "font-semibold")}>
                      {roleName(u.roleId)}
                    </div>
                    <div className="text-xs text-muted">{accessLabel(u.access, lookup)}</div>
                  </td>
                  <td className="px-3.5 py-3">
                    <UserStatusBadge status={u.status} />
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-gray-700">
                    <LastLogin u={u} />
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2 text-right">
                    <UserRowActions u={u} canManage={canManage} blocker={deleteBlocker(u, actorId, users)} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Narrower screens: one card per user */}
      <ul className="m-0 flex list-none flex-col p-0 lg:hidden">
        {slice.length === 0 ? (
          <li className="p-10 text-center text-sm text-muted">{filtering ? "No users match these filters." : "No users yet."}</li>
        ) : (
          slice.map((u) => (
            <li key={u.id} onClick={(e) => openRow(e, `/users/${u.id}`)} className={cn("flex flex-col gap-3 border-t border-gray-100 px-4 py-4 text-sm tabular-nums first:border-t-0 hover:bg-brand-soft/50", rowLinkClass)}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <UserName u={u} isMe={u.id === actorId} />
                </div>
                <div className="shrink-0 whitespace-nowrap">
                  <UserRowActions u={u} canManage={canManage} blocker={deleteBlocker(u, actorId, users)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
                <CardField label="Role">
                  <span className={cn(u.roleId === SUPER_ADMIN_ROLE_ID && "font-semibold")}>{roleName(u.roleId)}</span>
                </CardField>
                <CardField label="Access">{accessLabel(u.access, lookup)}</CardField>
                <CardField label="Phone">{u.phone}</CardField>
                <CardField label="Username">@{u.username}</CardField>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <UserStatusBadge status={u.status} />
                <span className="text-xs text-muted">
                  Last login: <LastLogin u={u} />
                </span>
              </div>
            </li>
          ))
        )}
      </ul>

      <div className="px-4 pb-3.5">
        <Pager page={current} pages={pages} onPage={setPage} summary={summary} />
        <p className="m-0 mt-2 text-xs text-muted">Passwords are stored securely hashed and are never shown.</p>
      </div>
    </section>
  );
}

/* Pieces shared by the table and the card view */

function UserName({ u, isMe }: { u: AppUser; isMe: boolean }) {
  return (
    <>
      <div className="font-medium">
        <Link href={`/users/${u.id}`} className="text-ink no-underline hover:underline">
          {u.fullName}
        </Link>
        {isMe && <span className="ml-1.5 text-xs font-normal text-muted">(you)</span>}
      </div>
      <div className="text-xs text-muted">{u.email}</div>
      <div className="text-xs text-muted">{u.id}</div>
    </>
  );
}

function LastLogin({ u }: { u: AppUser }) {
  return u.lastLogin ? <>{formatDateTime(u.lastLogin)}</> : <span className="text-muted">Never</span>;
}

function UserRowActions({ u, canManage, blocker }: { u: AppUser; canManage: boolean; blocker: ReturnType<typeof deleteBlocker> }) {
  const canDelete = useApp().access("users.users").delete;
  return (
    <>
      {canManage && (
        <IconLink href={`/users/${u.id}/edit`} label={`Edit ${u.fullName}`}>
          <PencilIcon />
        </IconLink>
      )}
      {canDelete && <DeleteUserButton id={u.id} name={u.fullName} blocker={blocker} />}
    </>
  );
}