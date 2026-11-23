"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Checkbox, TextField } from "@/components/forms/Fields";
import { Alert } from "@/components/ui/Feedback";
import { resetAttentionDialog } from "@/components/layout/AttentionDialog";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    // TODO: POST /api/auth/token/ (JWT) with { username, password }, store the token in an httpOnly cookie.
    if (!form.get("username") || !form.get("password")) {
      setError("Enter your username and password.");
      return;
    }
    // Show the "Needs your attention" pop-up again after each sign-in.
    resetAttentionDialog();
    router.push("/dashboard");
  }

  return (
    <AuthLayout
      side={
        <div className="my-auto flex max-w-md flex-col gap-4">
          <h1 className="text-4xl font-bold leading-tight">Every business, every branch, one place.</h1>
          <p className="text-base leading-relaxed text-sidebar-text">
            Sales, stock, expenses, staff and reports across all your shops — with access set by role.
          </p>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="my-auto flex w-full max-w-sm flex-col gap-4.5">
        <div>
          <h2 className="text-2xl font-bold">Sign in</h2>
          <p className="mt-1 text-sm text-muted">Use the account your administrator created for you.</p>
        </div>
        {error && <Alert tone="danger">{error}</Alert>}
        <TextField label="Username or email" name="username" autoComplete="username" />
        <TextField label="Password" name="password" type="password" autoComplete="current-password" />
        <div className="flex items-center justify-between">
          <Checkbox label="Remember me" name="remember" />
          <Link href="/forgot-password" className="text-sm font-medium text-brand">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg">
          Sign in
        </Button>
        <p className="text-center text-sm text-muted">
          First time here?{" "}
          <Link href="/setup" className="font-semibold text-brand">
            Set up the Super Admin
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
