"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Copy, Eye, EyeOff, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  CellStack,
  ConfirmDialog,
  DataTable,
  FilterBar,
  IconButton,
  Pagination,
  SelectField,
  TextAreaField,
  TextField,
  useApp,
  type Column,
  type FilterDef,
} from "@/components";
import { Drawer } from "@/components/ui/Drawer";
import { PasswordInput } from "./PasswordInput";
import { cn, formatDate } from "@/lib/utils";
import { useToday } from "@/lib/utils/use-today";
import { inScope } from "@/lib/scope";
import { deleteWalletEntry, revealWalletPassword, saveWalletEntry } from "@/lib/passwords/actions";
import {
  CHANGE_AFTER_DAYS,
  REVEAL_SECONDS,
  WALLET_CATEGORIES,
  changeDue,
  siteName,
  type WalletCategory,
  type WalletEntry,
} from "@/lib/passwords";

const PAGE_SIZE = 15;
const EMPTY: Record<string, string> = { place: "all", category: "all", status: "all" };
const MASK = "••••••••";

type Flash = { tone: "success" | "danger" | "info"; text: string } | null;

/** Shared logins for the business: delivery portals, supplier sites, banking, Wi-Fi, CCTV… */
export function PasswordWalletView({ entries }: { entries: WalletEntry[] }) {
  const router = useRouter();
  const today = useToday();
  const { shops, businesses, access } = useApp();
  const allowed = access("passwords");
  const canReveal = allowed.approve;

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<{ entry?: WalletEntry } | null>(null);
  const [toDelete, setToDelete] = useState<WalletEntry | null>(null);
  const [flash, setFlash] = useState<Flash>(null);
  // Passwords on screen right now, by entry id. Each one hides itself after REVEAL_SECONDS.
  const [shown, setShown] = useState<Record<string, string>>({});
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach(clearTimeout);
  }, []);

  const shopName = (id?: string) => shops.find((s) => s.id === id)?.name ?? id ?? "";
  const businessName = (id: string) => businesses.find((b) => b.id === id)?.name ?? id;
  const placeOf = (e: WalletEntry) => (e.shopId ? `shop:${e.shopId}` : `biz:${e.businessId}`);

  function hide(id: string) {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setShown((s) => {
      const next = { ...s };
      delete next[id];
      return next;
    });
  }

  async function show(e: WalletEntry) {
    const result = await revealWalletPassword(e.id, "show");
    if (!result.ok) return setFlash({ tone: "danger", text: result.error });
    clearTimeout(timers.current.get(e.id));
    timers.current.set(
      e.id,
      setTimeout(() => hide(e.id), REVEAL_SECONDS * 1000),
    );
    setShown((s) => ({ ...s, [e.id]: result.password }));
  }

  async function copyPassword(e: WalletEntry) {
    // Already on screen: that call was logged, no need to ask again
    let password = shown[e.id];
    if (password === undefined) {
      const result = await revealWalletPassword(e.id, "copy");
      if (!result.ok) return setFlash({ tone: "danger", text: result.error });
      password = result.password;
    }
    await copyText(password, `Password for ${e.name} copied.`);
  }

  async function copyText(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      setFlash({ tone: "success", text: done });
    } catch {
      setFlash({ tone: "danger", text: "Couldn't copy. Your browser blocked the clipboard — show the password and copy it by hand." });
    }
  }

  // --- filters -------------------------------------------------------------
  const places = [
    ...new Map(entries.map((e) => [placeOf(e), e.shopId ? shopName(e.shopId) : `All shops · ${businessName(e.businessId)}`])),
  ].sort((a, b) => a[1].localeCompare(b[1]));
  const categories = WALLET_CATEGORIES.filter((c) => entries.some((e) => e.category === c));

  const q = search.trim().toLowerCase();
  const filtered = entries.filter(
    (e) =>
      (filters.place === "all" || placeOf(e) === filters.place) &&
      (filters.category === "all" || e.category === filters.category) &&
      (filters.status === "all" || (filters.status === "due") === changeDue(e, today)) &&
      (!q ||
        [e.id, e.name, e.category, e.username ?? "", e.email ?? "", e.agentNumber ?? "", e.siteNumber ?? "", e.url ?? "", shopName(e.shopId), businessName(e.businessId)]
          .join(" ")
          .toLowerCase()
          .includes(q)),
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageRows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const dueCount = entries.filter((e) => changeDue(e, today)).length;

  const filterDefs: FilterDef[] = [
    ...(places.length > 1
      ? [{ name: "place", label: "Business / Shop", options: [{ value: "all", label: "All shops" }, ...places.map(([value, label]) => ({ value, label }))] }]
      : []),
    { name: "category", label: "Category", options: [{ value: "all", label: "All categories" }, ...categories.map((c) => ({ value: c, label: c }))] },
    {
      name: "status",
      label: "Password age",
      options: [
        { value: "all", label: "Any age" },
        { value: "due", label: "Change due" },
        { value: "ok", label: "Up to date" },
      ],
    },
  ];

  // --- table ---------------------------------------------------------------
  /**
   * One labelled value with a copy button, e.g. "Email  kandy@…  [copy]". Long values are cut short
   * (full value on hover) so the table fits the screen. Nothing is shown when the value is empty.
   */
  const copyLine = (e: WalletEntry, label: string, value: string | undefined) =>
    value ? (
      <div key={label} className="flex min-w-0 items-center gap-1.5">
        <span className="w-10 shrink-0 text-[11px] font-medium uppercase tracking-wide text-muted">{label}</span>
        <span className="min-w-0 truncate font-mono text-[13px]" title={value}>
          {value}
        </span>
        <SmallButton label={`Copy ${label.toLowerCase()} for ${e.name}`} onClick={() => copyText(value, `${label} for ${e.name} copied.`)}>
          <Copy className="size-3.5" />
        </SmallButton>
      </div>
    ) : null;
  const stack = (lines: ReactNode[], width: string) =>
    lines.some(Boolean) ? (
      // Fixed widths: the text is cut short with "…" instead of pushing the table wider than the screen
      <div className={cn("flex flex-col gap-0.5", width)}>{lines}</div>
    ) : (
      <span className="text-muted">—</span>
    );
  const placeLabel = (e: WalletEntry) => (e.shopId ? shopName(e.shopId) : "All shops");

  // Few columns on a laptop, more as the screen gets wider; phones and tablets get cards.
  const columns: Column<WalletEntry>[] = [
    {
      key: "name",
      header: "Login",
      cell: (e) => (
        <div className="min-w-40">
          <div className="font-semibold">{e.name}</div>
          {/* Only in the 1280–1535px table, where the Business / Shop column is hidden (cards have their own row) */}
          <div className="hidden text-xs text-muted xl:block 2xl:hidden">{placeLabel(e)}</div>
          <div className="text-xs text-muted">
            {e.category} · {e.id}
          </div>
          {e.url && (
            <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-xs text-brand hover:underline">
              {siteName(e.url)}
            </a>
          )}
        </div>
      ),
    },
    {
      key: "place",
      header: "Business / Shop",
      hideBelow: "2xl",
      cell: (e) => <CellStack primary={placeLabel(e)} secondary={businessName(e.businessId)} />,
    },
    {
      key: "account",
      header: "Email / Username",
      cell: (e) => stack([copyLine(e, "Email", e.email), copyLine(e, "User", e.username)], "w-52 2xl:w-72"),
    },
    {
      key: "password",
      header: "Password",
      cell: (e) => {
        const value = shown[e.id];
        if (!canReveal) return <span className="font-mono tracking-wider text-muted" title="You don't have permission to see passwords">{MASK}</span>;
        return (
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <span className={cn("max-w-32 truncate font-mono text-[13px] 2xl:max-w-44", value === undefined && "tracking-wider text-muted")} title={value}>
              {value ?? MASK}
            </span>
            {value === undefined ? (
              <SmallButton label={`Show password for ${e.name}`} onClick={() => show(e)}>
                <Eye className="size-3.5" />
              </SmallButton>
            ) : (
              <SmallButton label={`Hide password for ${e.name}`} onClick={() => hide(e.id)}>
                <EyeOff className="size-3.5" />
              </SmallButton>
            )}
            <SmallButton label={`Copy password for ${e.name}`} onClick={() => copyPassword(e)}>
              <Copy className="size-3.5" />
            </SmallButton>
          </span>
        );
      },
    },
    {
      key: "numbers",
      header: "Agent / Site no.",
      cell: (e) => (
        stack([copyLine(e, "Agent", e.agentNumber), copyLine(e, "Site", e.siteNumber)], "w-40")
      ),
    },
    {
      key: "changed",
      header: "Changed",
      hideBelow: "xl",
      cell: (e) => (
        <span className="inline-flex flex-col items-start gap-1">
          <span className="whitespace-nowrap">{formatDate(e.passwordChangedAt)}</span>
          {changeDue(e, today) && <Badge tone="warning">Change due</Badge>}
        </span>
      ),
    },
  ];

  async function confirmDelete() {
    if (!toDelete) return;
    const result = await deleteWalletEntry(toDelete.id);
    setFlash(result.ok ? { tone: "success", text: `${toDelete.name} deleted.` } : { tone: "danger", text: result.error });
    if (result.ok) {
      hide(toDelete.id);
      router.refresh();
    }
  }

  const openEditor = (entry?: WalletEntry) => {
    setFlash(null);
    setEditing({ entry });
  };

  return (
    <>
      <div className="flex items-start gap-2.5 rounded-lg border border-line bg-brand-soft px-4 py-3 text-sm text-ink-2">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
        <p className="m-0">
          Shared logins for your shops. Passwords stay hidden until someone with permission shows or copies one — each time is
          recorded in the Audit Log, and a shown password hides again after {REVEAL_SECONDS} seconds.
          {today && dueCount > 0 && (
            <>
              {" "}
              <button
                type="button"
                className="font-semibold text-brand hover:underline"
                onClick={() => {
                  setFilters((f) => ({ ...f, status: "due" }));
                  setPage(1);
                }}
              >
                {dueCount} password{dueCount === 1 ? " is" : "s are"} over {CHANGE_AFTER_DAYS} days old
              </button>
              .
            </>
          )}
        </p>
      </div>

      {flash && <Alert tone={flash.tone}>{flash.text}</Alert>}

      <DataTable
        columns={columns}
        rows={pageRows}
        getRowId={(e) => e.id}
        minWidth={1000}
        // Under 1280px there isn't room for every field side by side next to the sidebar: one card per login
        cardsBelow="xl"
        // Click a row to edit it (the show / copy buttons and links inside work as usual)
        onRowClick={allowed.edit ? (e) => openEditor(e) : undefined}
        actions={
          // Clicking the row also opens the editor; the pencil makes that obvious
          allowed.edit || allowed.delete
            ? (e) => (
                <div className="inline-flex gap-1.5">
                  {allowed.edit && <IconButton label={`Edit ${e.name}`} icon={<Pencil className="size-4" />} onClick={() => openEditor(e)} />}
                  {allowed.delete && (
                    <IconButton label={`Delete ${e.name}`} tone="danger" icon={<Trash2 className="size-4" />} onClick={() => setToDelete(e)} />
                  )}
                </div>
              )
            : undefined
        }
        toolbar={
          <FilterBar
            searchPlaceholder="Search login, username, website or shop"
            search={search}
            onSearchChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            filters={filterDefs}
            values={filters}
            onChange={(name, value) => {
              setFilters((f) => ({ ...f, [name]: value }));
              setPage(1);
            }}
            onClear={() => {
              setFilters(EMPTY);
              setSearch("");
              setPage(1);
            }}
            actions={
              allowed.add && (
                <Button icon={<Plus className="size-4" aria-hidden="true" />} onClick={() => openEditor()}>
                  Add login
                </Button>
              )
            }
          />
        }
        footer={<Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} noun="logins" onPageChange={setPage} />}
        emptyMessage={entries.length ? "No logins match these filters." : "No logins saved yet."}
      />

      {editing && (
        <WalletDrawer
          entry={editing.entry}
          onClose={() => setEditing(null)}
          onSaved={(text, id) => {
            setEditing(null);
            hide(id); // a changed password must not stay on screen with its old value
            setFlash({ tone: "success", text });
            router.refresh();
          }}
        />
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete login?"
        message={`“${toDelete?.name ?? ""}” and its password will be removed from the wallet. This can't be undone.`}
        confirmLabel="Delete login"
        danger
      />
    </>
  );
}

/** Small icon button inside a table cell (copy, show / hide). */
function SmallButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-gray-100 hover:text-ink"
    >
      {children}
    </button>
  );
}

/** Add or edit a login. When editing, the password is left empty: type a new one only to change it. */
function WalletDrawer({
  entry,
  onClose,
  onSaved,
}: {
  entry?: WalletEntry;
  onClose: () => void;
  onSaved: (message: string, id: string) => void;
}) {
  const { shops, businesses, businessId: scopeBusiness, shopId: scopeShop } = useApp();
  const scope = { businessId: scopeBusiness, shopId: scopeShop };

  // Where the login is used: one shop, or all the shops of a business
  const scopedBusinesses = businesses.filter((b) => scope.businessId === "all" || b.id === scope.businessId || shops.some((s) => s.id === scope.shopId && s.businessId === b.id));
  const placeOptions = scopedBusinesses.flatMap((b) => [
    { value: `biz:${b.id}`, label: `All shops · ${b.name}` },
    ...shops
      .filter((s) => s.businessId === b.id && inScope(scope, { businessId: s.businessId, shopId: s.id }))
      .map((s) => ({ value: `shop:${s.id}`, label: s.name })),
  ]);
  const initialPlace = entry
    ? entry.shopId
      ? `shop:${entry.shopId}`
      : `biz:${entry.businessId}`
    : scope.shopId !== "all"
      ? `shop:${scope.shopId}`
      : scopedBusinesses.length === 1
        ? `biz:${scopedBusinesses[0].id}`
        : "";
  // When editing, keep the entry's own place in the list even if the top-bar scope changed
  if (initialPlace && !placeOptions.some((o) => o.value === initialPlace) && entry) {
    placeOptions.unshift({
      value: initialPlace,
      label: entry.shopId ? (shops.find((s) => s.id === entry.shopId)?.name ?? entry.shopId) : `All shops · ${businesses.find((b) => b.id === entry.businessId)?.name ?? ""}`,
    });
  }

  const [place, setPlace] = useState(initialPlace);
  const [name, setName] = useState(entry?.name ?? "");
  const [category, setCategory] = useState<WalletCategory | "">(entry?.category ?? "");
  const [url, setUrl] = useState(entry?.url ?? "");
  const [username, setUsername] = useState(entry?.username ?? "");
  const [email, setEmail] = useState(entry?.email ?? "");
  const [agentNumber, setAgentNumber] = useState(entry?.agentNumber ?? "");
  const [siteNumber, setSiteNumber] = useState(entry?.siteNumber ?? "");
  const [password, setPassword] = useState("");
  const [notes, setNotes] = useState(entry?.notes ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!place) return setError("Choose the business or shop it's for.");
    if (!category) return setError("Choose a category.");
    const [kind, id] = place.split(":");
    setSaving(true);
    const result = await saveWalletEntry({
      id: entry?.id,
      businessId: kind === "biz" ? id : (shops.find((s) => s.id === id)?.businessId ?? ""),
      shopId: kind === "shop" ? id : "",
      name,
      category,
      url,
      username,
      email,
      agentNumber,
      siteNumber,
      password,
      notes,
    });
    setSaving(false);
    if (!result.ok) return setError(result.error);
    onSaved(entry ? `${name.trim()} updated${password ? " with its new password" : ""}.` : `${name.trim()} saved to the wallet.`, result.id);
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title={entry ? `Edit ${entry.name}` : "Add login"}
      description="A login your shops share, e.g. a delivery portal, supplier website, Wi-Fi or CCTV."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="wallet-form" disabled={saving}>
            {saving ? "Saving…" : entry ? "Save changes" : "Save login"}
          </Button>
        </>
      }
    >
      <form id="wallet-form" noValidate onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2" autoComplete="off">
        {error && (
          <div className="col-span-full">
            <Alert tone="danger">{error}</Alert>
          </div>
        )}
        <SelectField
          label="Used by"
          name="place"
          required
          full
          placeholder="Choose a business or shop"
          hint="Choose “All shops” for a login the whole business shares, like online banking."
          value={place}
          onChange={(e) => setPlace(e.target.value)}
          options={placeOptions}
        />
        <TextField label="Name" name="name" required placeholder="e.g. Uber Eats Manager" value={name} onChange={(e) => setName(e.target.value)} />
        <SelectField
          label="Category"
          name="category"
          required
          placeholder="Choose a category"
          value={category}
          onChange={(e) => setCategory(e.target.value as WalletCategory)}
          options={WALLET_CATEGORIES.map((c) => ({ value: c, label: c }))}
        />
        <TextField
          label="Website or app"
          name="url"
          type="url"
          full
          placeholder="https://merchants.ubereats.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <TextField
          label="Email"
          name="wallet_email"
          type="email"
          autoComplete="off"
          placeholder="Email on the account"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextField
          label="Username"
          name="wallet_username"
          autoComplete="off"
          placeholder="Username or account number"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <TextField
          label="Agent number"
          name="agent_number"
          autoComplete="off"
          placeholder="e.g. 204518"
          value={agentNumber}
          onChange={(e) => setAgentNumber(e.target.value)}
        />
        <TextField
          label="Site number"
          name="site_number"
          autoComplete="off"
          placeholder="e.g. 0031"
          value={siteNumber}
          onChange={(e) => setSiteNumber(e.target.value)}
        />
        <PasswordInput
          value={password}
          onChange={setPassword}
          required={!entry}
          hint={
            entry
              ? `Leave empty to keep the current password (last changed ${formatDate(entry.passwordChangedAt)}).`
              : "Use Generate for a strong random password, then set the same one on the website."
          }
        />
        <TextAreaField
          label="Notes"
          name="notes"
          rows={3}
          placeholder="Who to call if locked out, where the OTP goes, PIN hints…"
          hint="Don't write other passwords here — notes aren't hidden."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </form>
    </Drawer>
  );
}
