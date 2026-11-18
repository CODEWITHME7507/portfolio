import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import NoteForm from "@/components/admin/notes/NoteForm";
import { requireAdmin } from "@/lib/auth";
import { getAdminNote, getNoteCategoryOptions } from "@/lib/data/admin-notes";
import { formatFileSize } from "@/lib/file-size";
import { NOTE_FILE_TYPES } from "@/types/note";

export const metadata: Metadata = {
  title: "Edit note (admin)",
  robots: { index: false, follow: false },
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditNotePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  const [note, categories, query] = await Promise.all([
    getAdminNote(supabase, id),
    getNoteCategoryOptions(supabase),
    searchParams,
  ]);
  if (!note) notFound();

  const justCreated = query.created === "1";

  return (
    <div>
      <Link href="/admin/notes" className="text-sm text-accent hover:underline">
        ← All notes
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
        Edit note
      </h1>
      <p className="mt-2 text-muted">{note.title}</p>

      {justCreated && (
        <p role="status" className="mt-4 rounded-xl border border-green-500/40 bg-green-500/10 p-3 text-sm text-green-500">
          Note created. You can keep editing below.
        </p>
      )}

      <div className="mt-6">
        <NoteForm
          mode="edit"
          noteId={note.id}
          initial={{
            title: note.title,
            description: note.description,
            subject: note.subject ?? "",
            categoryId: note.category_id ?? "",
            isPublished: note.is_published,
          }}
          categories={categories}
          currentFile={{
            name: note.file_name,
            typeLabel: NOTE_FILE_TYPES[note.file_type],
            size: formatFileSize(note.file_size_bytes),
            downloads: note.download_count,
          }}
        />
      </div>
    </div>
  );
}