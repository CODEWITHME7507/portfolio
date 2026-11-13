import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { signOut } from "@/app/admin/actions";

export const metadata: Metadata = {
  title: "Admin dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardPage() {
  const { email } = await requireAdmin();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-bold">Admin dashboard</h1>
      <p className="mt-3 text-muted">
        Signed in as <span className="text-foreground">{email}</span>. Admin
        access verified.
      </p>
      <p className="mt-2 text-sm text-muted">
        The management sections are built in Phase 7.
      </p>

      <form action={signOut} className="mt-8">
        <button
          type="submit"
          className="rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold transition hover:border-accent hover:text-accent"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}