"use client";

import { useId, useState } from "react";
import { Eye, EyeOff, Wand2 } from "lucide-react";
import { Button } from "@/components";
import { cn } from "@/lib/utils";
import { MAX_PASSWORD_LENGTH, generatePassword, passwordStrength } from "@/lib/passwords";

/**
 * Password box with show / hide, Generate and a strength hint. Browsers are told not to fill in or save it.
 * Used by Password Wallet › Add / Edit login and the Password wallet card on Add shop.
 */
export function PasswordInput({
  value,
  onChange,
  required,
  hint,
  name = "wallet_secret",
  error,
  label = "Password",
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  required: boolean;
  hint?: string;
  /** Form field name, also the error key (focus goes here when the form finds a problem) */
  name?: string;
  error?: string;
  label?: string;
  placeholder?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const strength = passwordStrength(value);
  const toneClass = { danger: "text-red-700", warning: "text-amber-700", success: "text-green-700" } as const;

  return (
    <div className="col-span-full flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-ink-2">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <input
            id={id}
            name={name}
            type={visible ? "text" : "password"}
            // "new-password" stops the browser filling in the user's own Retail Core password
            autoComplete="new-password"
            spellCheck={false}
            maxLength={MAX_PASSWORD_LENGTH}
            aria-describedby={`${id}-hint`}
            aria-invalid={error ? true : undefined}
            placeholder={placeholder ?? (required ? "Enter the password" : "Unchanged")}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-11 w-full rounded-lg border border-line-strong bg-surface pl-3 pr-11 font-mono text-sm text-ink placeholder:font-sans placeholder:text-gray-400 aria-[invalid=true]:border-red-500"
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            title={visible ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-1 my-auto grid size-9 place-items-center rounded-md text-muted hover:bg-gray-100 hover:text-ink"
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <Button
          variant="secondary"
          icon={<Wand2 className="size-4" aria-hidden="true" />}
          onClick={() => {
            onChange(generatePassword());
            setVisible(true);
          }}
        >
          Generate
        </Button>
      </div>
      <p id={`${id}-hint`} className={cn("m-0 text-xs", error ? "text-red-700" : "text-muted")}>
        {error ?? (
          <>
            {strength && (
              <>
                Strength: <span className={cn("font-semibold", toneClass[strength.tone])}>{strength.label}</span>
                {hint && " · "}
              </>
            )}
            {hint}
          </>
        )}
      </p>
    </div>
  );
}
