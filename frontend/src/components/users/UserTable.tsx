"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { buildLookup, formatDateTime } from "@/lib/stock";
import { SUPER_ADMIN_ROLE_ID, USER_PAGE_SIZE, USER_STATUSES, accessLabel, deleteBlocker } from "@/lib/users";
import {
  EmptyRow,
  EyeIcon,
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
    <section className="flex flex-col rounded-xl border border-line bg-surface">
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

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] border-collapse text-sm tabular-nums">
          <thead>
            <HeadRow>
              <Th>User ID</Th>
              <Th>Name</Th>
              <Th>Phone</Th>
              <Th>Username</Th>
              <Th>Role</Th>
              <Th>Business / Shop access</Th>
              <Th>Status</Th>
              <Th>Last login</Th>
              <Th right>Actions</Th>
            </HeadRow>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <EmptyRow colSpan={9}>{filtering ? "No users match these filters." : "No users yet."}</EmptyRow>
            ) : (
              slice.map((u) => (
                <tr key={u.id} className="border-t border-gray-100">
                  <td className="whitespace-nowrap px-3.5 py-3">{u.id}</td>
                  <td className="px-3.5 py-3">
                    <div className="font-medium">
                      {u.fullName}
                      {u.id === actorId && <span className="ml-1.5 text-xs font-normal text-muted">(you)</span>}
                    </div>
                    <div className="text-xs text-muted">{u.email}</div>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3">{u.phone}</td>
                  <td className="px-3.5 py-3">{u.username}</td>
                  <td
                    className={cn("whitespace-nowrap px-3.5 py-3", u.roleId === SUPER_ADMIN_ROLE_ID && "font-semibold")}
                  >
                    {roleName(u.roleId)}
                  </td>
                  <td className="px-3.5 py-3">{accessLabel(u.access, lookup)}</td>
                  <td className="px-3.5 py-3">
                    <UserStatusBadge status={u.status} />
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-gray-700">
                    {u.lastLogin ? formatDateTime(u.lastLogin) : <span className="text-muted">Never</span>}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2 text-right">
                    <IconLink href={`/users/${u.id}`} label={`View ${u.fullName}`}>
                      <EyeIcon />
                    </IconLink>
                    {canManage && (
                      <>
                        <IconLink href={`/users/${u.id}/edit`} label={`Edit ${u.fullName}`}>
                          <PencilIcon />
                        </IconLink>
                        <DeleteUserButton id={u.id} name={u.fullName} blocker={deleteBlocker(u, actorId, users)} />
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="px-4 pb-3.5">
        <Pager page={current} pages={pages} onPage={setPage} summary={summary} />
        <p className="m-0 mt-2 text-xs text-muted">Passwords are stored securely hashed and are never shown.</p>
      </div>
    </section>
  );
}