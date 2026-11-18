import type { Metadata } from "next";
import Link from "next/link";
import NotesTable from "@/components/admin/notes/NotesTable";
import { requireAdmin } from "@/lib/auth";
import { getAdminNotes } from "@/lib/data/admin-notes";

export const metadata: Metadata = {
  title: "Notes (admin)",
  robots: { index: false, follow: false },
};

export default async function AdminNotesPage() {
  const { supabase } = await requireAdmin();
  const notes = await getAdminNotes(supabase);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Notes
          </h1>
          <p className="mt-2 text-muted">
            Every note and learning resource, including drafts that visitors
            cannot see.
          </p>
        </div>
        <Link
          href="/admin/notes/new"
          className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
        >
          New note
        </Link>
      </div>

      <div className="mt-6">
        {notes.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="font-medium">No notes yet.</p>
          </div>
        ) : (
          <NotesTable notes={notes} />
        )}
      </div>
    </div>
  );
}