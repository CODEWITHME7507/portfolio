"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  cleanScreenshotText,
  isValidScreenshotPath,
  MAX_SCREENSHOTS_PER_PROJECT,
} from "@/lib/validations/screenshot";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Result = { ok: true } | { ok: false; error: string };

// The browser uploads the file straight to storage (using your admin login).
// These actions then record it in the database, after checking everything again.

export async function addProjectScreenshot(
  projectId: string,
  path: string
): Promise<Result> {
  const { supabase } = await requireAdmin();

  if (!UUID_PATTERN.test(projectId) || !isValidScreenshotPath(projectId, path)) {
    return { ok: false, error: "Invalid upload." };
  }

  // Confirm the file really exists in storage.
  const folder = `projects/${projectId}/images`;
  const fileName = path.slice(folder.length + 1);
  const { data: files, error: listError } = await supabase.storage
    .from("public-media")
    .list(folder, { search: fileName, limit: 10 });

  if (listError || !files?.some((file) => file.name === fileName)) {
    return { ok: false, error: "The uploaded file was not found." };
  }

  const discard = () => supabase.storage.from("public-media").remove([path]);

  const { count, error: countError } = await supabase
    .from("project_images")
    .select("id", { count: "exact", head: true })
    .eq("project_id", projectId);

  if (countError) {
    await discard();
    return { ok: false, error: "Could not save the screenshot." };
  }
  if ((count ?? 0) >= MAX_SCREENSHOTS_PER_PROJECT) {
    await discard();
    return {
      ok: false,
      error: `A project can have at most ${MAX_SCREENSHOTS_PER_PROJECT} screenshots.`,
    };
  }

  const { data: last } = await supabase
    .from("project_images")
    .select("sort_order")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const sortOrder = ((last?.sort_order as number | undefined) ?? -1) + 1;

  const { error: insertError } = await supabase.from("project_images").insert({
    project_id: projectId,
    storage_path: path,
    sort_order: sortOrder,
  });

  if (insertError) {
    await discard();
    return { ok: false, error: "Could not save the screenshot." };
  }

  updateTag("projects");
  return { ok: true };
}

export async function updateProjectScreenshot(
  imageId: string,
  altText: string,
  caption: string
): Promise<Result> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(imageId)) return { ok: false, error: "Invalid screenshot." };

  const cleaned = cleanScreenshotText(altText, caption);
  if (!cleaned.ok) return cleaned;

  const { data, error } = await supabase
    .from("project_images")
    .update({ alt_text: cleaned.alt, caption: cleaned.caption })
    .eq("id", imageId)
    .select("id")
    .maybeSingle();

  if (error) return { ok: false, error: "Could not save the changes." };
  if (!data) return { ok: false, error: "That screenshot no longer exists." };

  updateTag("projects");
  return { ok: true };
}

export async function deleteProjectScreenshot(imageId: string): Promise<Result> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(imageId)) return { ok: false, error: "Invalid screenshot." };

  const { data: row, error: readError } = await supabase
    .from("project_images")
    .select("project_id, storage_path")
    .eq("id", imageId)
    .maybeSingle();

  if (readError || !row) return { ok: false, error: "That screenshot no longer exists." };

  const { error: deleteError } = await supabase
    .from("project_images")
    .delete()
    .eq("id", imageId);

  if (deleteError) return { ok: false, error: "Could not delete the screenshot." };

  // Delete the file after the row is gone (best effort).
  const path = row.storage_path as string;
  if (path.startsWith(`projects/${row.project_id}/images/`)) {
    await supabase.storage.from("public-media").remove([path]);
  }

  updateTag("projects");
  return { ok: true };
}

export async function moveProjectScreenshot(
  imageId: string,
  direction: "up" | "down"
): Promise<Result> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(imageId)) return { ok: false, error: "Invalid screenshot." };
  if (direction !== "up" && direction !== "down") {
    return { ok: false, error: "Invalid direction." };
  }

  const { data: row, error: readError } = await supabase
    .from("project_images")
    .select("project_id")
    .eq("id", imageId)
    .maybeSingle();

  if (readError || !row) return { ok: false, error: "That screenshot no longer exists." };

  const { data: rows, error: listError } = await supabase
    .from("project_images")
    .select("id, sort_order")
    .eq("project_id", row.project_id)
    .order("sort_order")
    .order("created_at");

  if (listError || !rows) return { ok: false, error: "Could not reorder the screenshots." };

  const index = rows.findIndex((item) => item.id === imageId);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= rows.length) return { ok: true };

  const reordered = [...rows];
  [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

  // Write sequential positions (only the rows that changed).
  const updates = reordered
    .map((item, position) =>
      item.sort_order === position
        ? null
        : supabase
            .from("project_images")
            .update({ sort_order: position })
            .eq("id", item.id)
    )
    .filter((update) => update !== null);

  const results = await Promise.all(updates);
  if (results.some((result) => result.error)) {
    return { ok: false, error: "Could not reorder the screenshots." };
  }

  updateTag("projects");
  return { ok: true };
}