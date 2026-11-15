"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isValidThumbnailPath } from "@/lib/validations/media";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Result = { ok: true } | { ok: false; error: string };

// The browser uploads the file straight to storage (using your admin login).
// These actions then record it in the database, after checking everything again.

export async function setProjectThumbnail(
  projectId: string,
  path: string
): Promise<Result> {
  const { supabase } = await requireAdmin();

  if (!UUID_PATTERN.test(projectId) || !isValidThumbnailPath(projectId, path)) {
    return { ok: false, error: "Invalid upload." };
  }

  // Confirm the file really exists in storage.
  const folder = `projects/${projectId}`;
  const fileName = path.slice(folder.length + 1);
  const { data: files, error: listError } = await supabase.storage
    .from("public-media")
    .list(folder, { search: fileName, limit: 10 });

  if (listError || !files?.some((file) => file.name === fileName)) {
    return { ok: false, error: "The uploaded file was not found." };
  }

  const { data: existing, error: readError } = await supabase
    .from("projects")
    .select("thumbnail_path")
    .eq("id", projectId)
    .maybeSingle();

  if (readError || !existing) {
    await supabase.storage.from("public-media").remove([path]);
    return { ok: false, error: "That project no longer exists." };
  }

  const { error: updateError } = await supabase
    .from("projects")
    .update({ thumbnail_path: path })
    .eq("id", projectId);

  if (updateError) {
    await supabase.storage.from("public-media").remove([path]);
    return { ok: false, error: "Could not save the thumbnail." };
  }

  // Delete the old file (best effort) so storage does not fill up.
  const oldPath = existing.thumbnail_path as string | null;
  if (oldPath && oldPath !== path && oldPath.startsWith(`${folder}/`)) {
    await supabase.storage.from("public-media").remove([oldPath]);
  }

  updateTag("projects");
  return { ok: true };
}

export async function removeProjectThumbnail(projectId: string): Promise<Result> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(projectId)) return { ok: false, error: "Invalid project." };

  const { data: existing, error: readError } = await supabase
    .from("projects")
    .select("thumbnail_path")
    .eq("id", projectId)
    .maybeSingle();

  if (readError || !existing) {
    return { ok: false, error: "That project no longer exists." };
  }

  const { error: updateError } = await supabase
    .from("projects")
    .update({ thumbnail_path: null })
    .eq("id", projectId);

  if (updateError) return { ok: false, error: "Could not remove the thumbnail." };

  const oldPath = existing.thumbnail_path as string | null;
  if (oldPath && oldPath.startsWith(`projects/${projectId}/`)) {
    await supabase.storage.from("public-media").remove([oldPath]);
  }

  updateTag("projects");
  return { ok: true };
}