import type { SupabaseClient } from "@supabase/supabase-js";

export type AdminScreenshot = {
  id: string;
  storage_path: string;
  alt_text: string | null;
  caption: string | null;
  sort_order: number;
};

export async function getProjectThumbnailPath(
  supabase: SupabaseClient,
  id: string
): Promise<string | null> {
  const { data, error } = await supabase
    .from("projects")
    .select("thumbnail_path")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Could not load the thumbnail: ${error.message}`);
  return (data?.thumbnail_path as string | null | undefined) ?? null;
}

export async function getProjectScreenshots(
  supabase: SupabaseClient,
  projectId: string
): Promise<AdminScreenshot[]> {
  const { data, error } = await supabase
    .from("project_images")
    .select("id, storage_path, alt_text, caption, sort_order")
    .eq("project_id", projectId)
    .order("sort_order")
    .order("created_at");

  if (error) throw new Error(`Could not load the screenshots: ${error.message}`);
  return (data ?? []) as AdminScreenshot[];
}