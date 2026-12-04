"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import {
  Alert,
  Button,
  DataTable,
  FilterBar,
  IconButton,
  SelectField,
  useApp,
  type Column,
  type FilterDef,
} from "@/components";
import { Drawer } from "@/components/ui/Drawer";
import { DeliveryFields } from "@/components/shops/ShopDeliveryFields";
import {
  DELIVERY_PLATFORMS,
  OWN_DELIVERY,
  deliveryErrors,
  emptyDelivery,
  formatDays,
  formatTime,
  platformLabel,
  type ShopDelivery,
} from "@/lib/shops";
import { saveShopDelivery } from "@/lib/shops/actions";

export interface DeliveryRow {
  id: string;
  name: string;
  delivery?: ShopDelivery;
}

const EMPTY_FILTERS: Record<string, string> = { shop: "all", platform: "all" };

/** Sales › Delivery platforms: each shop's delivery apps and supplier delivery rules, in one table. */
export function DeliveryPlatformsTable({ rows }: { rows: DeliveryRow[] }) {
  const allowed = useApp().access("sales.delivery");
  const canAdd = allowed.add;
  const canEdit = allowed.edit;

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  // The drawer: null = closed; shopId "" = "Add delivery" (choose a shop), otherwise that shop's details
  const [drawer, setDrawer] = useState<{ shopId: string } | null>(null);

  const filterDefs: FilterDef[] = [
    {
      name: "shop",
      label: "Business / Shop",
      options: [
        { value: "all", label: "All shops" },
        ...[...rows].sort((a, b) => a.name.localeCompare(b.name)).map((r) => ({ value: r.id, label: r.name })),
      ],
    },
    {
      name: "platform",
      label: "Platform",
      options: [
        { value: "all", label: "All platforms" },
        { value: "any", label: "Delivers to customers" },
        { value: "none", label: "No customer delivery" },
        ...DELIVERY_PLATFORMS.map((p) => ({ value: p, label: p })),
      ],
    },
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (filters.shop !== "all" && r.id !== filters.shop) return false;
      const d = r.delivery;
      const delivers = !!d?.customerDelivery;
      const f = filters.platform;
      if (f === "any" && !delivers) return false;
      if (f === "none" && delivers) return false;
      if (
        f !== "all" &&
        f !== "any" &&
        f !== "none" &&
        !(delivers && d!.platforms.some((p) => p.platform === f))
      )
        return false;
      if (!q) return true;
      const text = [
        r.id,
        r.name,
        ...(d?.platforms ?? []).flatMap((p) => [
          platformLabel(p),
          p.storeId ?? "",
        ]),
      ];
      return text.some((v) => v.toLowerCase().includes(q));
    });
  }, [rows, search, filters]);

  // "Uber Eats · 3 shops" chips above the table
  const counts = DELIVERY_PLATFORMS.map((p) => ({
    platform: p,
    shops: rows.filter(
      (r) =>
        r.delivery?.customerDelivery &&
        r.delivery.platforms.some((x) => x.platform === p),
    ).length,
  })).filter((c) => c.shops > 0);

  const columns: Column<DeliveryRow>[] = [
    {
      key: "name",
      header: "Business / Shop",
      cell: (r) => (
        <div>
          <Link
            href={`/shops/${r.id}`}
            className="font-medium text-ink no-underline hover:underline"
          >
            {r.name}
          </Link>
          <div className="text-xs text-muted">{r.id}</div>
        </div>
      ),
    },
    {
      key: "platforms",
      header: "Customer delivery",
      cell: (r) =>
        r.delivery?.customerDelivery && r.delivery.platforms.length ? (
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {r.delivery.platforms.map((p) => (
              <li key={p.platform} className="text-sm">
                <span className="font-medium">{platformLabel(p)}</span>
                {p.platform !== OWN_DELIVERY && <StoreId value={p.storeId} />}
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-muted">No delivery</span>
        ),
    },
    {
      key: "supplierDays",
      header: "Supplier deliveries",
      cell: (r) => {
        const d = r.delivery;
        if (!d?.supplierDays.length && !d?.receiveFrom && !d?.receiveTo)
          return <span className="text-muted">Not set</span>;
        return (
          <div>
            <div className="whitespace-nowrap">
              {d.supplierDays.length ? formatDays(d.supplierDays) : "Any day"}
            </div>
            {(d.receiveFrom || d.receiveTo) && (
              <div className="whitespace-nowrap text-xs text-muted">
                {d.receiveFrom ? formatTime(d.receiveFrom) : "Any time"} –{" "}
                {d.receiveTo ? formatTime(d.receiveTo) : "close"}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "contact",
      header: "Receiving contact",
      hideBelow: "xl",
      cell: (r) => {
        const d = r.delivery;
        if (!d?.receivingContact && !d?.receivingPhone)
          return <span className="text-muted">—</span>;
        return (
          <div>
            {d.receivingContact && <div>{d.receivingContact}</div>}
            {d.receivingPhone && (
              <a
                href={`tel:${d.receivingPhone.replace(/\s/g, "")}`}
                className="whitespace-nowrap text-xs hover:underline"
              >
                {d.receivingPhone}
              </a>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={filtered}
        getRowId={(r) => r.id}
        // Click a shop → its delivery drawer (the shop name link still opens the full shop page).
        // Without Edit access, a click opens the shop page instead.
        onRowClick={canEdit ? (r) => setDrawer({ shopId: r.id }) : undefined}
        rowHref={(r) => `/shops/${r.id}`}
        minWidth={760}
        toolbar={
          <>
            <FilterBar
              searchPlaceholder="Search shop, platform or store ID"
              search={search}
              onSearchChange={setSearch}
              filters={filterDefs}
              values={filters}
              onChange={(name, value) =>
                setFilters((f) => ({ ...f, [name]: value }))
              }
              onClear={() => {
                setFilters(EMPTY_FILTERS);
                setSearch("");
              }}
              actions={
                canAdd && (
                  <Button
                    icon={<Plus className="size-4" aria-hidden="true" />}
                    onClick={() => setDrawer({ shopId: "" })}
                  >
                    Add delivery
                  </Button>
                )
              }
            />
            {counts.length > 0 && (
              <div className="flex flex-wrap gap-2 border-b border-line px-4 py-3 text-xs">
                {counts.map((c) => (
                  <button
                    key={c.platform}
                    type="button"
                    onClick={() => setFilters((f) => ({ ...f, platform: c.platform }))}
                    className="rounded-full border border-line bg-brand-soft px-2.5 py-1 font-medium text-brand hover:border-brand"
                    title={`Show shops on ${c.platform}`}
                  >
                    {c.platform} · {c.shops} shop{c.shops === 1 ? "" : "s"}
                  </button>
                ))}
              </div>
            )}
          </>
        }
        actions={
          canEdit
            ? (r) => (
                <IconButton
                  label={`Edit delivery for ${r.name}`}
                  icon={<Pencil className="size-4" />}
                  onClick={() => setDrawer({ shopId: r.id })}
                />
              )
            : undefined
        }
        emptyMessage={
          rows.length === 0
            ? "No shops yet."
            : "No shops match your search or filter."
        }
      />

      {/* key: a fresh form each time it opens, filled from the chosen shop */}
      <DeliveryDrawer
        key={drawer ? `open-${drawer.shopId}` : "closed"}
        open={drawer !== null}
        initialShopId={drawer?.shopId ?? ""}
        onClose={() => setDrawer(null)}
        shops={rows}
      />
    </>
  );
}

function StoreId({ value }: { value?: string }) {
  if (!value) return <span className="text-xs text-muted"> · no store ID</span>;
  if (/^https?:\/\//i.test(value))
    return (
      <>
        {" · "}
        <a
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-brand hover:underline"
        >
          store page
        </a>
      </>
    );
  return <span className="text-xs text-muted"> · {value}</span>;
}

/**
 * Side drawer with the same delivery fields as Shop Management › Edit shop (DeliveryFields).
 * Choose a shop → its saved delivery details are filled in → change them → Save.
 */
function DeliveryDrawer({
  open,
  initialShopId,
  onClose,
  shops,
}: {
  open: boolean;
  initialShopId: string;
  onClose: () => void;
  shops: DeliveryRow[];
}) {
  const router = useRouter();
  const deliveryOf = (id: string) =>
    shops.find((s) => s.id === id)?.delivery ?? emptyDelivery();
  const [shopId, setShopId] = useState(initialShopId);
  const [delivery, setDelivery] = useState<ShopDelivery>(() =>
    deliveryOf(initialShopId),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState("");
  const [pending, startTransition] = useTransition();
  const shopName = shops.find((s) => s.id === shopId)?.name;

  const chooseShop = (id: string) => {
    setShopId(id);
    setDelivery(deliveryOf(id));
    setErrors({});
    setSaveError("");
  };

  // Same as the shop form: a fixed problem's message goes away as soon as it's fixed
  const change = (next: ShopDelivery) => {
    setDelivery(next);
    if (Object.keys(errors).length) {
      const still = deliveryErrors(next);
      setErrors((prev) =>
        Object.fromEntries(Object.entries(prev).filter(([k]) => still[k])),
      );
    }
  };

  const save = () => {
    if (!shopId) return setSaveError("Choose a shop.");
    const found = deliveryErrors(delivery);
    setErrors(found);
    if (Object.keys(found).length)
      return setSaveError("Please fix the marked fields.");
    setSaveError("");
    startTransition(async () => {
      const result = await saveShopDelivery(shopId, delivery);
      if (!result.ok) return setSaveError(result.error);
      onClose();
      router.refresh();
    });
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      extraWide
      title={
        initialShopId && shopName ? `Delivery · ${shopName}` : "Add delivery"
      }
      description="Customer delivery platforms, and when suppliers deliver stock."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={pending || !shopId}>
            {pending ? "Saving…" : "Save delivery"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {saveError && <Alert tone="danger">{saveError}</Alert>}

        {/* Opened from a row's pencil: the shop is fixed. From "Add delivery": choose it. */}
        {!initialShopId && (
          <div className="max-w-sm">
            <SelectField
              label="Business / Shop"
              required
              placeholder="Choose a shop"
              value={shopId}
              onChange={(e) => chooseShop(e.target.value)}
              options={shops.map((s) => ({ value: s.id, label: s.name }))}
            />
          </div>
        )}

        {shopId ? (
          // Same fields as the shop form, customer and supplier parts side by side so it fits one screen
          <DeliveryFields
            value={delivery}
            onChange={change}
            errors={errors}
            split
          />
        ) : (
          <p className="m-0 rounded-lg border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
            Choose a shop to see and change its delivery details.
          </p>
        )}
      </div>
    </Drawer>
  );
}
