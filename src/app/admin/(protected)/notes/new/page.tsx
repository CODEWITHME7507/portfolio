import type { Metadata } from "next";
import Link from "next/link";
import NoteForm from "@/components/admin/notes/NoteForm";
import { requireAdmin } from "@/lib/auth";
import { getNoteCategoryOptions } from "@/lib/data/admin-notes";
import { EMPTY_NOTE_FIELDS } from "@/lib/validations/note";

export const metadata: Metadata = {
  title: "New note (admin)",
  robots: { index: false, follow: false },
};

export default async function NewNotePage() {
  const { supabase } = await requireAdmin();
  const categories = await getNoteCategoryOptions(supabase);

  return (
    <div>
      <Link href="/admin/notes" className="text-sm text-accent hover:underline">
        ← All notes
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
        New note
      </h1>
      <p className="mt-2 text-muted">
        Upload a study note or learning resource. The file is stored privately
        and visitors download it through the website.
      </p>

      <div className="mt-6">
        <NoteForm
          mode="create"
          initial={EMPTY_NOTE_FIELDS}
          categories={categories}
        />
      </div>
    </div>
  );
}