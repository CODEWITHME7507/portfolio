"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn, type LoginState } from "@/app/admin/actions";

const initialState: LoginState = {};

const inputClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground placeholder:text-muted";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);
  const notAdmin = useSearchParams().get("error") === "not-admin";

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {notAdmin && (
        <p role="alert" className="rounded-xl border border-border bg-surface-2 p-3 text-sm">
          That account does not have admin access.
        </p>
      )}

      <div>
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="password" className="text-sm font-medium">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </div>

      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-red-500">
        {state.error}
      </p>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-brand px-5 py-3 font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}