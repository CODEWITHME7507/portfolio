"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Every action starts with requireAdmin(), because server actions can be
// called directly and must never trust the page that rendered the button.

export async function setNotePublished(
  id: string,
  publish: boolean
): Promise<void> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) throw new Error("Invalid note.");

  const { error } = await supabase
    .from("notes")
    .update({ is_published: publish })
    .eq("id", id);

  if (error) throw new Error("Could not update the note.");
  updateTag("notes");
}

export async function deleteNote(id: string): Promise<void> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) throw new Error("Invalid note.");

  // Read the file path first, because deleting the note removes the row.
  const { data: row, error: readError } = await supabase
    .from("notes")
    .select("file_path")
    .eq("id", id)
    .maybeSingle();

  if (readError) throw new Error("Could not read the note.");
  if (!row) return;

  const { error } = await supabase.from("notes").delete().eq("id", id);
  if (error) throw new Error("Could not delete the note.");

  // Remove the stored file after the row is gone. Only files that live in this
  // note's own folder are removed. If this step fails, a harmless unused file
  // stays in storage, but no page is ever left pointing at it.
  const path = row.file_path as string;
  if (path.startsWith(`notes/${id}/`)) {
    await supabase.storage.from("resources").remove([path]);
  }

  updateTag("notes");
}