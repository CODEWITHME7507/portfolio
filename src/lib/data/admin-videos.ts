import type { SupabaseClient } from "@supabase/supabase-js";

export type AdminVideoRow = {
  id: string;
  title: string;
  slug: string;
  is_published: boolean;
  is_featured: boolean;
  published_at: string;
  view_count: number;
  category: { name: string } | null;
};

export type AdminVideoDetail = {
  id: string;
  title: string;
  slug: string;
  category_id: string | null;
  description: string;
  youtube_url: string;
  youtube_id: string;
  published_at: string;
  is_featured: boolean;
  is_published: boolean;
};

// Admin view: includes drafts. Row Level Security still checks the admin login.
export async function getAdminVideos(
  supabase: SupabaseClient
): Promise<AdminVideoRow[]> {
  const { data, error } = await supabase
    .from("videos")
    .select(
      "id, title, slug, is_published, is_featured, published_at, view_count, category:video_categories(name)"
    )
    .order("published_at", { ascending: false })
    .limit(200);

  if (error) throw new Error(`Could not load videos: ${error.message}`);
  return (data ?? []) as unknown as AdminVideoRow[];
}

export async function getAdminVideo(
  supabase: SupabaseClient,
  id: string
): Promise<AdminVideoDetail | null> {
  const { data, error } = await supabase
    .from("videos")
    .select(
      "id, title, slug, category_id, description, youtube_url, youtube_id, published_at, is_featured, is_published"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Could not load the video: ${error.message}`);
  return (data as AdminVideoDetail | null) ?? null;
}

export async function getVideoCategoryOptions(
  supabase: SupabaseClient
): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase
    .from("video_categories")
    .select("id, name")
    .order("sort_order")
    .order("name");

  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return (data ?? []) as { id: string; name: string }[];
}