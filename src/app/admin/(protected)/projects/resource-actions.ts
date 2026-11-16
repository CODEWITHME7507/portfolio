"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  cleanDownloadName,
  cleanResourceMeta,
  isValidResourcePath,
  MAX_RESOURCES_PER_PROJECT,
} from "@/lib/validations/resource";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Result = { ok: true } | { ok: false; error: string };

// The browser uploads the file straight to the PRIVATE resources bucket
// (using your admin login). These actions then record it in the database,
// after checking everything again.

export async function addProjectResource(
  projectId: string,
  path: string,
  title: string,
  kind: string,
  fileName: string
): Promise<Result> {
  const { supabase } = await requireAdmin();

  if (!UUID_PATTERN.test(projectId) || !isValidResourcePath(projectId, path)) {
    return { ok: false, error: "Invalid upload." };
  }

  const meta = cleanResourceMeta(title, kind);
  if (!meta.ok) return meta;

  const downloadName = cleanDownloadName(fileName);
  if (!downloadName) return { ok: false, error: "Invalid file name." };

  // Confirm the file really exists, and read its real size from storage.
  const folder = `projects/${projectId}/resources`;
  const storedName = path.slice(folder.length + 1);
  const { data: files, error: listError } = await supabase.storage
    .from("resources")
    .list(folder, { search: storedName, limit: 10 });

  const found = files?.find((file) => file.name === storedName);
  if (listError || !found) {
    return { ok: false, error: "The uploaded file was not found." };
  }

  const discard = () => supabase.storage.from("resources").remove([path]);

  const { count, error: countError } = await supabase
    .from("project_resources")
    .select("id", { count: "exact", head: true })
    .eq("project_id", projectId);

  if (countError) {
    await discard();
    return { ok: false, error: "Could not save the file." };
  }
  if ((count ?? 0) >= MAX_RESOURCES_PER_PROJECT) {
    await discard();
    return {
      ok: false,
      error: `A project can have at most ${MAX_RESOURCES_PER_PROJECT} files.`,
    };
  }

  const size = (found.metadata as { size?: number } | null)?.size ?? null;

  const { error: insertError } = await supabase.from("project_resources").insert({
    project_id: projectId,
    title: meta.title,
    kind: meta.kind,
    file_path: path,
    file_name: downloadName,
    file_size_bytes: size,
  });

  if (insertError) {
    await discard();
    return { ok: false, error: "Could not save the file." };
  }

  updateTag("projects");
  return { ok: true };
}

export async function updateProjectResource(
  resourceId: string,
  title: string,
  kind: string
): Promise<Result> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(resourceId)) return { ok: false, error: "Invalid file." };

  const meta = cleanResourceMeta(title, kind);
  if (!meta.ok) return meta;

  const { data, error } = await supabase
    .from("project_resources")
    .update({ title: meta.title, kind: meta.kind })
    .eq("id", resourceId)
    .select("id")
    .maybeSingle();

  if (error) return { ok: false, error: "Could not save the changes." };
  if (!data) return { ok: false, error: "That file no longer exists." };

  updateTag("projects");
  return { ok: true };
}

export async function deleteProjectResource(resourceId: string): Promise<Result> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(resourceId)) return { ok: false, error: "Invalid file." };

  const { data: row, error: readError } = await supabase
    .from("project_resources")
    .select("project_id, file_path")
    .eq("id", resourceId)
    .maybeSingle();

  if (readError || !row) return { ok: false, error: "That file no longer exists." };

  const { error: deleteError } = await supabase
    .from("project_resources")
    .delete()
    .eq("id", resourceId);

  if (deleteError) return { ok: false, error: "Could not delete the file." };

  // Delete the stored file after the row is gone (best effort).
  const path = row.file_path as string;
  if (path.startsWith(`projects/${row.project_id}/resources/`)) {
    await supabase.storage.from("resources").remove([path]);
  }

  updateTag("projects");
  return { ok: true };
}