"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  cleanNoteDownloadName,
  cleanNoteFields,
  isValidNotePath,
  MAX_NOTE_BYTES,
  noteFileType,
  type NoteSaveInput,
  type NoteSaveResult,
} from "@/lib/validations/note";
import { fileExtension } from "@/lib/validations/resource";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Every action starts with requireAdmin(), because server actions can be
// called directly and must never trust the page that rendered the button.
//
// Note files are uploaded by the browser straight to the PRIVATE resources
// bucket (using your admin login) under notes/<note id>/. These actions then
// check everything again before saving the note.

type CheckedFile = {
  path: string;
  fileName: string;
  fileType: string;
  size: number;
};

async function checkUpload(
  supabase: SupabaseClient,
  noteId: string,
  upload: { path: unknown; fileName: unknown }
): Promise<{ ok: true; file: CheckedFile } | { ok: false; error: string }> {
  const path = typeof upload.path === "string" ? upload.path : "";
  if (!isValidNotePath(noteId, path)) return { ok: false, error: "Invalid upload." };

  const fileName = cleanNoteDownloadName(upload.fileName);
  const fileType = fileName ? noteFileType(fileName) : null;
  if (!fileName || !fileType || fileExtension(path) !== fileType) {
    return { ok: false, error: "That file type is not allowed." };
  }

  // Confirm the file really exists, and read its real size from storage.
  const folder = `notes/${noteId}`;
  const storedName = path.slice(folder.length + 1);
  const { data: files, error } = await supabase.storage
    .from("resources")
    .list(folder, { search: storedName, limit: 10 });

  const found = files?.find((file) => file.name === storedName);
  if (error || !found) {
    return { ok: false, error: "The uploaded file was not found." };
  }

  const size = (found.metadata as { size?: number } | null)?.size ?? 0;
  if (size <= 0) return { ok: false, error: "That file is empty." };
  if (size > MAX_NOTE_BYTES) {
    return { ok: false, error: "The file must be 25 MB or smaller." };
  }

  return { ok: true, file: { path, fileName, fileType, size } };
}

// Removes an uploaded file that will not be used, but only if its path has
// exactly the shape this note's uploads have.
async function discardUpload(
  supabase: SupabaseClient,
  noteId: string,
  path: unknown
): Promise<void> {
  if (typeof path === "string" && isValidNotePath(noteId, path)) {
    await supabase.storage.from("resources").remove([path]);
  }
}

export async function createNote(input: NoteSaveInput): Promise<NoteSaveResult> {
  const { supabase } = await requireAdmin();

  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid request." };
  }
  const id = typeof input.id === "string" ? input.id : "";
  if (!UUID_PATTERN.test(id)) return { ok: false, error: "Invalid note." };

  const upload = input.upload ?? null;

  const cleaned = cleanNoteFields(input);
  if (!cleaned.ok) {
    if (upload) await discardUpload(supabase, id, upload.path);
    return { ok: false, fieldErrors: cleaned.fieldErrors };
  }

  if (!upload) {
    return { ok: false, fieldErrors: { file: "Choose a file to upload." } };
  }

  const checked = await checkUpload(supabase, id, upload);
  if (!checked.ok) {
    await discardUpload(supabase, id, upload.path);
    return { ok: false, fieldErrors: { file: checked.error } };
  }

  const { error } = await supabase.from("notes").insert({
    id,
    ...cleaned.data,
    file_path: checked.file.path,
    file_name: checked.file.fileName,
    file_type: checked.file.fileType,
    file_size_bytes: checked.file.size,
  });

  if (error) {
    await discardUpload(supabase, id, checked.file.path);
    return {
      ok: false,
      error:
        error.code === "23505"
          ? "This note was already saved."
          : "Could not save the note. Please try again.",
    };
  }

  updateTag("notes");
  return { ok: true, id };
}

export async function updateNote(input: NoteSaveInput): Promise<NoteSaveResult> {
  const { supabase } = await requireAdmin();

  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid request." };
  }
  const id = typeof input.id === "string" ? input.id : "";
  if (!UUID_PATTERN.test(id)) return { ok: false, error: "Invalid note." };

  const upload = input.upload ?? null;

  const cleaned = cleanNoteFields(input);
  if (!cleaned.ok) {
    if (upload) await discardUpload(supabase, id, upload.path);
    return { ok: false, fieldErrors: cleaned.fieldErrors };
  }

  const { data: existing, error: readError } = await supabase
    .from("notes")
    .select("file_path")
    .eq("id", id)
    .maybeSingle();

  if (readError || !existing) {
    if (upload) await discardUpload(supabase, id, upload.path);
    return { ok: false, error: "That note no longer exists." };
  }

  let fileChanges: Record<string, unknown> = {};
  let newPath: string | null = null;

  if (upload) {
    const checked = await checkUpload(supabase, id, upload);
    if (!checked.ok) {
      await discardUpload(supabase, id, upload.path);
      return { ok: false, fieldErrors: { file: checked.error } };
    }
    newPath = checked.file.path;
    fileChanges = {
      file_path: checked.file.path,
      file_name: checked.file.fileName,
      file_type: checked.file.fileType,
      file_size_bytes: checked.file.size,
    };
  }

  const { error } = await supabase
    .from("notes")
    .update({ ...cleaned.data, ...fileChanges })
    .eq("id", id);

  if (error) {
    if (newPath) await discardUpload(supabase, id, newPath);
    return { ok: false, error: "Could not save the note. Please try again." };
  }

  // The new file is saved, so the old one can go (only if it lives in this
  // note's own folder).
  const oldPath = existing.file_path as string;
  if (newPath && oldPath !== newPath && oldPath.startsWith(`notes/${id}/`)) {
    await supabase.storage.from("resources").remove([oldPath]);
  }

  updateTag("notes");
  return { ok: true, id };
}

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