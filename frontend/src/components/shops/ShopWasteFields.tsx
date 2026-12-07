"use client";

import { FormSection, SelectField, TextAreaField, TextField } from "@/components";
import { WASTE_FREQUENCIES, WASTE_METHODS, type ShopWaste } from "@/lib/shops";

interface ShopWasteFieldsProps {
  value: ShopWaste;
  onChange: (next: ShopWaste) => void;
  /** Keyed by the names wasteErrors() returns */
  errors: Record<string, string>;
}

/**
 * "Waste Management" card on the shop form (Shop Management › Add / Edit shop). All fields are optional.
 * A next collection date is also booked as a pick-up in Property Management › Waste collection.
 * Controlled: the parent owns the value and the errors.
 */
export function ShopWasteFields({
  value,
  onChange,
  errors,
  fill,
}: ShopWasteFieldsProps & {
  /** Grow to the column's height (see FormSection) */ fill?: boolean;
}) {
  const set = (patch: Partial<ShopWaste>) => onChange({ ...value, ...patch });

  return (
    <FormSection
      title="Waste Management"
      description="Optional. How this shop gets rid of its waste, and who collects it."
      columns={2}
      fill={fill}
    >
      <SelectField
        label="Waste management method"
        name="waste_method"
        placeholder="Select method"
        options={WASTE_METHODS.map((m) => ({ value: m.value, label: m.label }))}
        value={value.method}
        onChange={(e) => set({ method: e.target.value })}
        error={errors.waste_method}
      />

      <TextField
        label="Waste collection provider"
        name="waste_provider"
        placeholder="e.g. Kandy Municipal Council"
        value={value.provider ?? ""}
        onChange={(e) => set({ provider: e.target.value })}
      />

      <SelectField
        label="Collection frequency"
        name="waste_frequency"
        placeholder="Select frequency"
        options={[...WASTE_FREQUENCIES]}
        value={value.frequency ?? ""}
        onChange={(e) => set({ frequency: e.target.value })}
        error={errors.waste_frequency}
      />

      <TextField
        label="Next collection date"
        name="waste_next_collection"
        type="date"
        value={value.nextCollection ?? ""}
        onChange={(e) => set({ nextCollection: e.target.value })}
        error={errors.waste_next_collection}
        hint="Added to Property › Waste collection"
      />

      <div className="col-span-full">
        <TextField
          label="Waste storage location"
          name="waste_storage_location"
          placeholder="e.g. Bins behind the rear entrance"
          value={value.storageLocation ?? ""}
          onChange={(e) => set({ storageLocation: e.target.value })}
          hint="Where waste is kept until it's removed. Used as the collection point"
        />
      </div>

      <TextAreaField
        label="Waste notes"
        name="waste_notes"
        rows={2}
        placeholder="e.g. Cardboard is flattened and kept separately for recycling."
        value={value.notes ?? ""}
        onChange={(e) => set({ notes: e.target.value })}
      />
    </FormSection>
  );
}
