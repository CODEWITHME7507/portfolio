import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { CategoryRef } from "@/types/content";
import type { NoteFileType, NoteSummary } from "@/types/note";

export const NOTES_PAGE_SIZE = 9;

export const NOTE_SORTS = {
  newest: "Newest",
  oldest: "Oldest",
  popular: "Most downloaded",
  title: "Title A–Z",
} as const;

export type NoteSort = keyof typeof NOTE_SORTS;

export type NoteQuery = {
  q: string;
  categoryId: string | null;
  fileType: NoteFileType | null;
  sort: NoteSort;
  page: number;
};

// The storage path (file_path) is deliberately NOT selected here.
// Visitors never see it; downloads go through /api/notes/[id]/download.
const SUMMARY_COLUMNS =
  "id, title, description, subject, file_name, file_type, file_size_bytes, download_count, created_at, category:note_categories(name, slug)";

export async function getNoteFilters() {
  "use cache";
  cacheLife("minutes");
  cacheTag("notes");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("note_categories")
    .select("id, name, slug")
    .order("sort_order");

  if (error) throw new Error(`Could not load note categories: ${error.message}`);

  return { categories: (data ?? []) as CategoryRef[] };
}

export async function getNotes(query: NoteQuery) {
  const supabase = createPublicClient();
  const from = (query.page - 1) * NOTES_PAGE_SIZE;
  const to = from + NOTES_PAGE_SIZE - 1;

  let request = supabase
    .from("notes")
    .select(SUMMARY_COLUMNS, { count: "exact" })
    .eq("is_published", true);

  if (query.q) {
    request = request.textSearch("search_vector", query.q, {
      type: "websearch",
      config: "english",
    });
  }
  if (query.categoryId) request = request.eq("category_id", query.categoryId);
  if (query.fileType) request = request.eq("file_type", query.fileType);

  switch (query.sort) {
    case "oldest":
      request = request.order("created_at", { ascending: true });
      break;
    case "popular":
      request = request
        .order("download_count", { ascending: false })
        .order("created_at", { ascending: false });
      break;
    case "title":
      request = request.order("title", { ascending: true });
      break;
    default:
      request = request.order("created_at", { ascending: false });
  }

  const { data, count, error } = await request.range(from, to);

  // PGRST103 = the requested page is beyond the last row.
  if (error?.code === "PGRST103") return { notes: [], total: 0 };
  if (error) throw new Error(`Could not load notes: ${error.message}`);

  return {
    notes: (data ?? []) as unknown as NoteSummary[],
    total: count ?? 0,
  };
}