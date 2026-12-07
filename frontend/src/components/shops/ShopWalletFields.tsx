"use client";

import { KeyRound, Plus, Trash2 } from "lucide-react";
import { FormSection, SelectField, TextAreaField, TextField } from "@/components";
import { PasswordInput } from "@/components/passwords/PasswordInput";
import { WALLET_CATEGORIES, type NewWalletLogin, type WalletCategory } from "@/lib/passwords";

/** One login row in the form, with a stable key so removing one doesn't shuffle the others. */
export type WalletLoginEntry = NewWalletLogin & { key: number };

/** Form field name (and error key) for one login field, e.g. "wallet_0_password". */
export const walletFieldName = (index: number, field: keyof NewWalletLogin) => `wallet_${index}_${field}`;

interface ShopWalletFieldsProps {
  value: WalletLoginEntry[];
  onChange: (next: WalletLoginEntry[]) => void;
  onAdd: () => void;
  onRemove: (key: number) => void;
  /** Keyed by walletFieldName() */
  errors: Record<string, string>;
}

/**
 * "Password wallet" card on the Add shop form: save the new shop's logins (delivery apps, Wi-Fi, till, CCTV…)
 * in the same step. Same fields as Password Wallet › Add login (the shop is the one being added). Optional.
 */
export function ShopWalletFields({ value, onChange, onAdd, onRemove, errors }: ShopWalletFieldsProps) {
  function set<K extends keyof NewWalletLogin>(key: number, field: K, v: NewWalletLogin[K]) {
    onChange(value.map((l) => (l.key === key ? { ...l, [field]: v } : l)));
  }

  return (
    <FormSection
      title="Password wallet"
      description="Optional. Logins the shop uses: delivery apps, supplier portals, Wi-Fi, till, CCTV. They're saved to the Password Wallet, where passwords stay hidden and every view is logged."
      columns={1}
    >
      {value.length === 0 && (
        <p className="m-0 flex items-center gap-2 rounded-lg border border-dashed border-line-strong px-4 py-3 text-sm text-muted">
          <KeyRound className="size-4 shrink-0" aria-hidden="true" />
          No logins added. You can also add them later from the Password Wallet.
        </p>
      )}

      {value.map((l, i) => {
        const name = (field: keyof NewWalletLogin) => walletFieldName(i, field);
        const text = (field: Exclude<keyof NewWalletLogin, "category" | "password">) => ({
          name: name(field),
          value: l[field],
          error: errors[name(field)],
          autoComplete: "off",
          onChange: (e: { target: { value: string } }) => set(l.key, field, e.target.value),
        });

        return (
          <div key={l.key} className="flex flex-col gap-3 rounded-lg border border-line p-3.5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="m-0 text-sm font-semibold">
                Login {i + 1}
                {l.name.trim() && <span className="font-normal text-muted"> · {l.name.trim()}</span>}
              </h3>
              <button
                type="button"
                onClick={() => onRemove(l.key)}
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Remove
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <TextField label="Name" required placeholder="e.g. Uber Eats Manager" {...text("name")} />
              <SelectField
                label="Category"
                required
                name={name("category")}
                placeholder="Choose a category"
                value={l.category}
                onChange={(e) => set(l.key, "category", e.target.value as WalletCategory)}
                options={WALLET_CATEGORIES.map((c) => ({ value: c, label: c }))}
                error={errors[name("category")]}
              />
              <div className="md:col-span-2">
                <TextField label="Website or app" type="url" placeholder="https://merchants.ubereats.com" {...text("url")} />
              </div>
              <TextField label="Email" type="email" placeholder="Email on the account" {...text("email")} />
              <TextField label="Username" placeholder="Username or account number" {...text("username")} />
              <TextField label="Agent number" placeholder="e.g. 204518" {...text("agentNumber")} />
              <TextField label="Site number" placeholder="e.g. 0031" {...text("siteNumber")} />
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              {/* Wrapped: the box spans its grid row in the wallet drawer, here it takes one column */}
              <div>
              <PasswordInput
                name={name("password")}
                value={l.password}
                onChange={(v) => set(l.key, "password", v)}
                required
                error={errors[name("password")]}
                hint="Use Generate for a strong one, then set the same password on the website."
              />
              </div>
              <TextAreaField label="Notes" full={false} rows={3} placeholder="Who to call if locked out, where the OTP goes…" {...text("notes")} />
            </div>
          </div>
        );
      })}

      <div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-hover"
        >
          <Plus className="size-4" aria-hidden="true" />
          {value.length === 0 ? "Add a login" : "Add another login"}
        </button>
      </div>
    </FormSection>
  );
}
