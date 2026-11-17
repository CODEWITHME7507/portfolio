import type { SupabaseClient } from "@supabase/supabase-js";
import type { NoteFileType } from "@/types/note";

export type AdminNoteRow = {
  id: string;
  title: string;
  file_name: string;
  file_type: NoteFileType;
  is_published: boolean;
  download_count: number;
  created_at: string;
  category: { name: string } | null;
};

export type AdminNoteDetail = {
  id: string;
  title: string;
  description: string;
  subject: string | null;
  category_id: string | null;
  file_name: string;
  file_type: NoteFileType;
  file_size_bytes: number | null;
  download_count: number;
  is_published: boolean;
};

// Admin view: includes drafts. Row Level Security still checks the admin login.
export async function getAdminNotes(
  supabase: SupabaseClient
): Promise<AdminNoteRow[]> {
  const { data, error } = await supabase
    .from("notes")
    .select(
      "id, title, file_name, file_type, is_published, download_count, created_at, category:note_categories(name)"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) throw new Error(`Could not load notes: ${error.message}`);
  return (data ?? []) as unknown as AdminNoteRow[];
}

export async function getAdminNote(
  supabase: SupabaseClient,
  id: string
): Promise<AdminNoteDetail | null> {
  const { data, error } = await supabase
    .from("notes")
    .select(
      "id, title, description, subject, category_id, file_name, file_type, file_size_bytes, download_count, is_published"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Could not load the note: ${error.message}`);
  return (data as AdminNoteDetail | null) ?? null;
}

export async function getNoteCategoryOptions(
  supabase: SupabaseClient
): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase
    .from("note_categories")
    .select("id, name")
    .order("sort_order")
    .order("name");

  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return (data ?? []) as { id: string; name: string }[];
}