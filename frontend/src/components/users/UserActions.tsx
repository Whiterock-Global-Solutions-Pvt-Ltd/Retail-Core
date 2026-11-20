"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { deleteRole, deleteUser, resetPassword } from "@/lib/users/actions";
import { MIN_PASSWORD_LENGTH, passwordProblems } from "@/lib/users";

const BinIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  </svg>
);

/**
 * Delete a user, with a confirm step. `blocker` (from deleteBlocker) explains why it's not allowed —
 * the button is then disabled and the reason shows as its tooltip.
 */
export function DeleteUserButton({
  id,
  name,
  blocker,
  variant = "icon",
}: {
  id: string;
  name: string;
  blocker: string | null;
  variant?: "icon" | "button";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const title = blocker ?? `Delete ${name}`;

  const handleClick = () => {
    if (blocker) return;
    if (!window.confirm(`Delete ${name}? This account has never been used, so nothing else is affected.`)) return;
    startTransition(async () => {
      const result = await deleteUser(id);
      if (!result.ok) {
        window.alert(result.error);
        return;
      }
      if (variant === "button") router.push("/users");
      router.refresh();
    });
  };

  if (variant === "button") {
    return (
      <Button variant="secondary" onClick={handleClick} disabled={!!blocker || pending} title={title}>
        <span className="text-red-700">{pending ? "Deleting…" : "Delete"}</span>
      </Button>
    );
  }
  return (
    <button
      type="button"
      aria-label={title}
      title={title}
      onClick={handleClick}
      disabled={!!blocker || pending}
      className="ml-1.5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <BinIcon />
    </button>
  );
}

/** Delete a custom role. Built-in roles and roles that still have users can't be deleted. */
export function DeleteRoleButton({ id, name, blocker }: { id: string; name: string; blocker: string | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      title={blocker ?? `Delete the ${name} role`}
      aria-label={blocker ?? `Delete the ${name} role`}
      disabled={!!blocker || pending}
      onClick={() => {
        if (!window.confirm(`Delete the ${name} role?`)) return;
        startTransition(async () => {
          const result = await deleteRole(id);
          if (!result.ok) window.alert(result.error);
          router.refresh();
        });
      }}
      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-red-700 hover:bg-red-50 disabled:hidden"
    >
      <BinIcon />
    </button>
  );
}

const inputCls =
  "h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

/**
 * Sets a temporary password for a user (e.g. they forgot theirs).
 * They must choose a new one the next time they sign in. The password is never shown again.
 */
export function ResetPasswordPanel({ id, username }: { id: string; username: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const problems = passwordProblems(password, username);

  if (!open) {
    return (
      <div className="flex flex-col items-start gap-2">
        {done && (
          <p role="status" className="m-0 text-sm text-green-700">
            Password reset. Give the temporary password to the user in person — they&apos;ll set a new one at sign-in.
          </p>
        )}
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Reset password
        </Button>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (problems.length) return setError(`Password needs: ${problems.join(", ").toLowerCase()}.`);
        if (password !== confirm) return setError("The passwords don't match.");
        startTransition(async () => {
          const result = await resetPassword(id, password, confirm);
          if (!result.ok) return setError(result.error);
          setPassword("");
          setConfirm("");
          setError(null);
          setOpen(false);
          setDone(true);
          router.refresh();
        });
      }}
    >
      <label className="flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
        Temporary password
        <input
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError(null);
          }}
          className={inputCls}
        />
        <span className="text-xs font-normal text-muted">
          At least {MIN_PASSWORD_LENGTH} characters, with letters and numbers.
        </span>
      </label>
      <label className="flex flex-col gap-1.5 text-[13px] font-medium text-gray-700">
        Confirm password
        <input
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            setError(null);
          }}
          className={inputCls}
        />
      </label>
      {error && (
        <p role="alert" className="m-0 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Set temporary password"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}