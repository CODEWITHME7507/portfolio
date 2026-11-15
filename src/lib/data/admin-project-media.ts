import type { SupabaseClient } from "@supabase/supabase-js";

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