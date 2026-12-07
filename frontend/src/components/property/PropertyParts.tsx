"use client";

import { useRef, useState, type ReactNode } from "react";
import { FileText, Paperclip, X } from "lucide-react";
import { Alert, SelectField, Tabs, useApp } from "@/components";
import { inScope } from "@/lib/scope";
import { FILE_ACCEPT, MAX_FILES, MAX_FILE_MB, formatFileSize, type PropertyAttachment } from "@/lib/property";

/** Sub-navigation for the Property Management pages. The active tab follows the URL. */
export function PropertyTabs({ actions }: { actions?: ReactNode }) {
  return (
    <Tabs
      items={[
        { label: "Assets", href: "/property" },
        { label: "Maintenance", href: "/property/maintenance" },
        { label: "Waste collection", href: "/property/waste" },
        { label: "Licences", href: "/property/licences" },
      ]}
      actions={actions}
    />
  );
}

/**
 * The business / shop chosen in the top bar, plus helpers to keep lists and forms inside it.
 * `shopName(id)` also works for shops outside the scope.
 */
export function usePropertyScope() {
  const { businessId, shopId, shops, businesses } = useApp();
  const scope = { businessId, shopId };
  const scopedShops = shops.filter((s) => inScope(scope, { businessId: s.businessId, shopId: s.id }));
  const shopName = (id: string) => shops.find((s) => s.id === id)?.name ?? id;
  const businessName = (id: string) => businesses.find((b) => b.id === id)?.name ?? "";
  return {
    scopedShops,
    /** The one shop in scope, to pre-select in forms */
    defaultShopId: shopId !== "all" ? shopId : scopedShops.length === 1 ? scopedShops[0].id : "",
    inView: (row: { businessId: string; shopId: string }) => inScope(scope, row),
    shopName,
    businessName,
    /** Show the shop column / filter only when more than one shop is in view */
    manyShops: scopedShops.length > 1,
  };
}

/** Shop picker for the add / edit drawers, limited to the shops in the top-bar scope. */
export function ShopSelect({
  value,
  onChange,
  disabled,
  hint,
}: {
  value: string;
  onChange: (shopId: string) => void;
  disabled?: boolean;
  hint?: string;
}) {
  const { scopedShops, shopName } = usePropertyScope();
  // When editing, keep the record's own shop in the list even if the scope changed
  const options = scopedShops.some((s) => s.id === value) || !value ? scopedShops : [{ id: value, name: shopName(value) }, ...scopedShops];
  return (
    <SelectField
      label="Shop"
      name="shop"
      required
      full
      disabled={disabled}
      hint={hint}
      placeholder="Select shop"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      options={options.map((s) => ({ value: s.id, label: s.name }))}
    />
  );
}

/**
 * Attach manuals, warranties, certificates… Keeps a list of file names and sizes.
 * TODO (Django): upload the File objects themselves as multipart/form-data.
 */
export function AttachmentsField({
  label,
  value,
  onChange,
  saved = [],
}: {
  label: string;
  value: PropertyAttachment[];
  onChange: (files: PropertyAttachment[]) => void;
  /** Names of the files already saved on the record (editing). Removing one needs Delete. */
  saved?: string[];
}) {
  // Property › Property documents (Users & Roles): see saved files / attach / remove saved ones
  const rights = useApp().access("property.documents");
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const full = value.length >= MAX_FILES;
  const isSaved = (name: string) => saved.includes(name);
  // Files the user may see: saved ones need View; the ones just picked are always shown
  const shown = value.filter((f) => rights.view || !isSaved(f.name));
  if (!rights.view && !rights.add) return null;

  function add(picked: File[]) {
    setError("");
    const tooBig = picked.filter((f) => f.size > MAX_FILE_MB * 1024 * 1024);
    const ok = picked
      .filter((f) => f.size <= MAX_FILE_MB * 1024 * 1024 && !value.some((x) => x.name === f.name))
      .map((f) => ({ name: f.name, sizeKb: Math.max(1, Math.round(f.size / 1024)) }));
    onChange([...value, ...ok].slice(0, MAX_FILES));
    if (tooBig.length) setError(`${tooBig.map((f) => f.name).join(", ")} is over ${MAX_FILE_MB} MB.`);
    else if (value.length + ok.length > MAX_FILES) setError(`You can attach up to ${MAX_FILES} files.`);
    if (input.current) input.current.value = ""; // lets the same file be picked again after removing it
  }

  return (
    <div className="col-span-full flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-ink-2">
        {label} <span className="font-normal text-muted">(optional)</span>
      </span>
      {rights.add && (
      <label
        className={
          "flex cursor-pointer items-center gap-3 rounded-xl border-[1.5px] border-dashed border-line-strong bg-gray-50 px-4 py-3 hover:border-brand" +
          (full ? " pointer-events-none opacity-50" : "")
        }
      >
        <Paperclip className="size-5 shrink-0 text-muted" aria-hidden="true" />
        <span className="flex flex-col">
          <span className="text-sm font-semibold text-brand">Click to attach files</span>
          <span className="text-xs text-muted">
            PDF, Word or image · up to {MAX_FILE_MB} MB each · max {MAX_FILES} files
          </span>
        </span>
        <input
          ref={input}
          type="file"
          accept={FILE_ACCEPT}
          multiple
          disabled={full}
          className="sr-only"
          onChange={(e) => add(Array.from(e.target.files ?? []))}
        />
      </label>
      )}
      {error && <Alert tone="warning">{error}</Alert>}
      {shown.length > 0 && (
        <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
          {shown.map((f) => (
            <li key={f.name} className="flex items-center gap-2.5 px-3 py-2 text-sm">
              <FileText className="size-4 shrink-0 text-muted" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate" title={f.name}>
                {f.name}
              </span>
              <span className="shrink-0 text-xs text-muted">{formatFileSize(f.sizeKb)}</span>
              {(!isSaved(f.name) || rights.delete) && (
                <button
                  type="button"
                  onClick={() => onChange(value.filter((x) => x.name !== f.name))}
                  className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-gray-100 hover:text-ink"
                  aria-label={`Remove ${f.name}`}
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Paperclip + count, with the file names on hover. */
export function AttachmentCount({ files }: { files: PropertyAttachment[] }) {
  const canSee = useApp().access("property.documents").view;
  if (!files.length || !canSee) return <span className="text-muted">—</span>;
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-sm" title={files.map((f) => f.name).join("\n")}>
      <Paperclip className="size-3.5 text-muted" aria-hidden="true" />
      {files.length === 1 ? (
        <span className="max-w-40 truncate">{files[0].name}</span>
      ) : (
        <>
          {files.length} files
        </>
      )}
    </span>
  );
}

/** Suggestions under a free-text field (<input list=…>). */
export function Suggestions({ id, options }: { id: string; options: string[] }) {
  return (
    <datalist id={id}>
      {options.map((o) => (
        <option key={o} value={o} />
      ))}
    </datalist>
  );
}
