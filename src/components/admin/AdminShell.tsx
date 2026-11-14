import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/admin/actions";
import AdminNav from "@/components/admin/AdminNav";
import ThemeToggle from "@/components/layout/ThemeToggle";

type Props = {
  email: string | undefined;
  children: React.ReactNode;
};

// The frame around every admin page: top bar, sidebar and content area.
export default function AdminShell({ email, children }: Props) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <p className="font-bold">
            Admin<span className="text-accent">.</span>
          </p>

          <div className="flex items-center gap-3">
            {email && (
              <span className="hidden text-sm text-muted sm:inline">
                {email}
              </span>
            )}
            <Link
              href="/"
              className="rounded-full border border-border px-4 py-2 text-sm text-muted transition hover:border-accent hover:text-accent"
            >
              View site
            </Link>
            <ThemeToggle />
            <form action={signOut}>
              <button
                type="submit"
                className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:gap-8">
        <aside className="lg:w-56 lg:shrink-0">
          <Suspense fallback={<div className="h-9" />}>
            <AdminNav />
          </Suspense>
        </aside>
        <main id="admin-main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}