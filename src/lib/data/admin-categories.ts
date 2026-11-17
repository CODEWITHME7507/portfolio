import type { SupabaseClient } from "@supabase/supabase-js";
import type { CategoryKind } from "@/lib/validations/category";

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  item_count: number;
};

const SOURCES = {
  project: { table: "project_categories", items: "projects" },
  video: { table: "video_categories", items: "videos" },
  note: { table: "note_categories", items: "notes" },
} as const;

// Lists the categories of one kind, with how many items use each one
// (drafts included, because this is the admin view).
export async function getAdminCategories(
  supabase: SupabaseClient,
  kind: CategoryKind
): Promise<AdminCategory[]> {
  const { table, items } = SOURCES[kind];

  const { data, error } = await supabase
    .from(table)
    .select(`id, name, slug, sort_order, ${items}(count)`)
    .order("sort_order")
    .order("name");

  if (error) throw new Error(`Could not load categories: ${error.message}`);

  return (data ?? []).map((row: Record<string, unknown>) => {
    const counts = row[items] as { count: number }[] | undefined;
    return {
      id: row.id as string,
      name: row.name as string,
      slug: row.slug as string,
      sort_order: row.sort_order as number,
      item_count: Number(counts?.[0]?.count ?? 0),
    };
  });
}