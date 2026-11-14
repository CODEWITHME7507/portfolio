export type VideoSummary = {
  id: string;
  slug: string;
  title: string;
  description: string;
  youtube_id: string;
  category_id: string | null;
  published_at: string;
  is_featured: boolean;
  view_count: number;
  category: { name: string; slug: string } | null;
};