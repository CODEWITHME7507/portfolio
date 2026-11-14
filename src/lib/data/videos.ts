import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { CategoryRef } from "@/types/content";
import type { VideoSummary } from "@/types/video";

export const VIDEOS_PAGE_SIZE = 9;

export const VIDEO_SORTS = {
  newest: "Newest",
  oldest: "Oldest",
  popular: "Most viewed",
  title: "Title A–Z",
} as const;

export type VideoSort = keyof typeof VIDEO_SORTS;

export type VideoQuery = {
  q: string;
  categoryId: string | null;
  sort: VideoSort;
  page: number;
};

const SUMMARY_COLUMNS =
  "id, slug, title, description, youtube_id, category_id, published_at, is_featured, view_count, category:video_categories(name, slug)";

export async function getVideoFilters() {
  "use cache";
  cacheLife("minutes");
  cacheTag("videos");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("video_categories")
    .select("id, name, slug")
    .order("sort_order")
    .order("name");

  if (error) throw new Error(`Could not load video categories: ${error.message}`);

  return { categories: (data ?? []) as CategoryRef[] };
}

export async function getVideos(query: VideoQuery) {
  const supabase = createPublicClient();
  const from = (query.page - 1) * VIDEOS_PAGE_SIZE;
  const to = from + VIDEOS_PAGE_SIZE - 1;

  let request = supabase
    .from("videos")
    .select(SUMMARY_COLUMNS, { count: "exact" })
    .eq("is_published", true);

  if (query.q) {
    request = request.textSearch("search_vector", query.q, {
      type: "websearch",
      config: "english",
    });
  }
  if (query.categoryId) request = request.eq("category_id", query.categoryId);

  switch (query.sort) {
    case "oldest":
      request = request.order("published_at", { ascending: true });
      break;
    case "popular":
      request = request
        .order("view_count", { ascending: false })
        .order("published_at", { ascending: false });
      break;
    case "title":
      request = request.order("title", { ascending: true });
      break;
    default:
      request = request.order("published_at", { ascending: false });
  }

  const { data, count, error } = await request.range(from, to);

  // PGRST103 = the requested page is beyond the last row.
  if (error?.code === "PGRST103") return { videos: [], total: 0 };
  if (error) throw new Error(`Could not load videos: ${error.message}`);

  return {
    videos: (data ?? []) as unknown as VideoSummary[],
    total: count ?? 0,
  };
}

export async function getVideoBySlug(slug: string): Promise<VideoSummary | null> {
  const supabase = createPublicClient();

  const { data, error } = await supabase
    .from("videos")
    .select(SUMMARY_COLUMNS)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error) throw new Error(`Could not load video: ${error.message}`);
  return (data as unknown as VideoSummary | null) ?? null;
}

// Same-category videos first, then the newest others.
export async function getRelatedVideos(
  video: VideoSummary,
  limit = 3
): Promise<VideoSummary[]> {
  const supabase = createPublicClient();

  const { data, error } = await supabase
    .from("videos")
    .select(SUMMARY_COLUMNS)
    .eq("is_published", true)
    .neq("id", video.id)
    .order("published_at", { ascending: false })
    .limit(24);

  if (error) throw new Error(`Could not load related videos: ${error.message}`);

  const candidates = (data ?? []) as unknown as VideoSummary[];
  const sameCategory = (item: VideoSummary) =>
    video.category_id !== null && item.category_id === video.category_id;

  return [
    ...candidates.filter(sameCategory),
    ...candidates.filter((item) => !sameCategory(item)),
  ].slice(0, limit);
}