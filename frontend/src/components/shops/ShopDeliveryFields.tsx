"use client";

import { Bike, Truck } from "lucide-react";
import {
  CheckboxChips,
  FormSection,
  TextAreaField,
  TextField,
} from "@/components";
import { cn } from "@/lib/utils";
import {
  DELIVERY_PLATFORMS,
  OWN_DELIVERY,
  WEEK_DAYS,
  type ShopDelivery,
} from "@/lib/shops";

interface DeliveryFieldsProps {
  value: ShopDelivery;
  onChange: (next: ShopDelivery) => void;
  /** Keyed by the names deliveryErrors() returns */
  errors: Record<string, string>;
}

/** "Delivery" card on the shop form (Shop Management › Add / Edit shop). */
export function ShopDeliveryFields({
  fill,
  ...props
}: DeliveryFieldsProps & {
  /** Grow to the column's height (see FormSection) */ fill?: boolean;
}) {
  return (
    <FormSection
      title="Delivery"
      description="How customers get orders from this shop, and when suppliers deliver stock."
      columns={1}
      fill={fill}
    >
      <DeliveryFields {...props} />
    </FormSection>
  );
}

/**
 * The delivery fields, in two parts. Used by the shop form and the Sales › Delivery platforms drawer,
 * so both always show the same thing:
 *  - Customer delivery: shop → customers (apps like Uber Eats, or the shop's own drivers)
 *  - Supplier deliveries: suppliers → shop (when and how stock can be dropped off)
 * Controlled: the parent owns the value and the errors.
 */
export function DeliveryFields({
  value,
  onChange,
  errors,
  split = false,
}: DeliveryFieldsProps & {
  /** Customer and supplier parts side by side (from md up) instead of one under the other. For wide drawers. */
  split?: boolean;
}) {
  const set = (patch: Partial<ShopDelivery>) =>
    onChange({ ...value, ...patch });

  const chosen = value.platforms.map((p) => p.platform);
  // Keep what was typed for platforms that stay ticked; list them in the fixed order
  const choosePlatforms = (names: string[]) =>
    set({
      platforms: DELIVERY_PLATFORMS.filter((n) => names.includes(n)).map(
        (n) => value.platforms.find((p) => p.platform === n) ?? { platform: n },
      ),
    });
  const setPlatform = (
    platform: string,
    patch: { storeId?: string; otherName?: string },
  ) =>
    set({
      platforms: value.platforms.map((p) =>
        p.platform === platform ? { ...p, ...patch } : p,
      ),
    });

  return (
    <div
      className={
        split
          ? "grid items-start gap-x-6 gap-y-5 md:grid-cols-2"
          : "flex flex-col gap-4"
      }
    >
      {/* --- Shop → customers --- */}
      <div className="flex min-w-0 flex-col gap-4">
        <SubHeading
          icon={<Bike className="size-4" />}
          title="Customer delivery"
        />

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-line px-3 py-2.5">
          <span className="text-sm">
            <span className="block font-medium">
              This shop delivers to customers
            </span>
            <span className="block text-xs text-muted">
              Through delivery apps or its own drivers
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={value.customerDelivery}
            onChange={(e) => set({ customerDelivery: e.target.checked })}
            className="peer sr-only"
          />
          {/* Switch look; the real checkbox above is visually hidden but keyboard-focusable */}
          <span
            aria-hidden="true"
            className={cn(
              "relative h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2",
              value.customerDelivery ? "bg-brand" : "bg-gray-300",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]",
                value.customerDelivery ? "left-[22px]" : "left-0.5",
              )}
            />
          </span>
        </label>

        {value.customerDelivery && (
          <>
            <div className="flex flex-col gap-1.5">
              <CheckboxChips
                label="Delivery platforms"
                options={[...DELIVERY_PLATFORMS]}
                value={chosen}
                onChange={choosePlatforms}
              />
              {errors.delivery_platforms && (
                <p className="m-0 text-xs text-red-700">
                  {errors.delivery_platforms}
                </p>
              )}
            </div>

            {/* One row per ticked platform. Own delivery has nothing to link to. */}
            {value.platforms.some((p) => p.platform !== OWN_DELIVERY) && (
              <div className="@container">
                <div className="grid gap-4 @md:grid-cols-2">
                  {value.platforms.map((p) =>
                    p.platform === OWN_DELIVERY ? null : p.platform ===
                      "Other" ? (
                      <div
                        key={p.platform}
                        className="col-span-full grid gap-4 @md:grid-cols-2"
                      >
                        <TextField
                          label="Other platform name"
                          name="delivery_other_name"
                          required
                          placeholder="e.g. Gopuff"
                          value={p.otherName ?? ""}
                          onChange={(e) =>
                            setPlatform("Other", { otherName: e.target.value })
                          }
                          error={errors.delivery_other_name}
                        />
                        <TextField
                          label={`${p.otherName?.trim() || "Other platform"} store ID / link`}
                          name="delivery_store_other"
                          placeholder="Store ID or page link"
                          value={p.storeId ?? ""}
                          onChange={(e) =>
                            setPlatform("Other", { storeId: e.target.value })
                          }
                        />
                      </div>
                    ) : (
                      <TextField
                        key={p.platform}
                        label={`${p.platform} store ID / link`}
                        name={`delivery_store_${p.platform}`}
                        placeholder="Store ID or page link"
                        value={p.storeId ?? ""}
                        onChange={(e) =>
                          setPlatform(p.platform, { storeId: e.target.value })
                        }
                        hint="Optional. Helps staff find the shop on the platform"
                      />
                    ),
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* --- Suppliers → shop --- */}
      <div
        className={cn(
          "flex min-w-0 flex-col gap-4 border-t border-line pt-4",
          // Side by side: a line between the columns instead of above
          split && "md:border-l md:border-t-0 md:pl-6 md:pt-0",
        )}
      >
        <SubHeading
          icon={<Truck className="size-4" />}
          title="Supplier deliveries"
        />

        <CheckboxChips
          label="Delivery days"
          options={WEEK_DAYS}
          value={value.supplierDays}
          onChange={(days) => set({ supplierDays: days })}
        />

        <div className="@container">
          <div className="grid gap-4 @sm:grid-cols-2">
            <TextField
              label="Receiving from"
              name="receive_from"
              type="time"
              value={value.receiveFrom ?? ""}
              onChange={(e) => set({ receiveFrom: e.target.value })}
            />
            <TextField
              label="Receiving until"
              name="receive_to"
              type="time"
              value={value.receiveTo ?? ""}
              onChange={(e) => set({ receiveTo: e.target.value })}
              error={errors.receive_to}
            />
            <TextField
              label="Receiving contact"
              name="receiving_contact"
              placeholder="Who drivers ask for"
              value={value.receivingContact ?? ""}
              onChange={(e) => set({ receivingContact: e.target.value })}
            />
            <TextField
              label="Contact phone"
              name="receiving_phone"
              type="tel"
              inputMode="tel"
              placeholder="077 123 4567"
              value={value.receivingPhone ?? ""}
              onChange={(e) => set({ receivingPhone: e.target.value })}
              error={errors.receiving_phone}
            />
          </div>
        </div>

        <TextAreaField
          label="Delivery instructions"
          name="delivery_instructions"
          rows={2}
          placeholder="e.g. Use the rear entrance. No parking at the front before 10 AM."
          value={value.instructions ?? ""}
          onChange={(e) => set({ instructions: e.target.value })}
        />
      </div>
    </div>
  );
}

function SubHeading({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <h3 className="m-0 flex items-center gap-2 text-sm font-semibold text-ink">
      <span
        className="flex size-7 items-center justify-center rounded-lg bg-brand-soft text-brand"
        aria-hidden="true"
      >
        {icon}
      </span>
      {title}
    </h3>
  );
}
