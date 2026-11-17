"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  CATEGORY_KINDS,
  cleanCategoryName,
  isCategoryKind,
  MAX_CATEGORIES_PER_KIND,
} from "@/lib/validations/category";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The browser only ever sends "project", "video" or "note". The real table
// names are chosen here, on the server.
const TABLES = {
  project: "project_categories",
  video: "video_categories",
  note: "note_categories",
} as const;

type Result = { ok: true } | { ok: false; error: string };

const DUPLICATE_MESSAGE = "A category with that name already exists.";

export async function addCategory(kind: string, name: string): Promise<Result> {
  const { supabase } = await requireAdmin();
  if (!isCategoryKind(kind)) return { ok: false, error: "Invalid category type." };

  const cleaned = cleanCategoryName(name);
  if (!cleaned.ok) return cleaned;

  const table = TABLES[kind];

  const { count, error: countError } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true });

  if (countError) return { ok: false, error: "Could not add the category." };
  if ((count ?? 0) >= MAX_CATEGORIES_PER_KIND) {
    return {
      ok: false,
      error: `You can have at most ${MAX_CATEGORIES_PER_KIND} categories here.`,
    };
  }

  const { data: last } = await supabase
    .from(table)
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const sortOrder = ((last?.sort_order as number | undefined) ?? 0) + 1;

  const { error } = await supabase
    .from(table)
    .insert({ name: cleaned.name, slug: cleaned.slug, sort_order: sortOrder });

  if (error) {
    return {
      ok: false,
      error: error.code === "23505" ? DUPLICATE_MESSAGE : "Could not add the category.",
    };
  }

  updateTag(CATEGORY_KINDS[kind].tag);
  return { ok: true };
}

export async function renameCategory(
  kind: string,
  id: string,
  name: string
): Promise<Result> {
  const { supabase } = await requireAdmin();
  if (!isCategoryKind(kind)) return { ok: false, error: "Invalid category type." };
  if (!UUID_PATTERN.test(id)) return { ok: false, error: "Invalid category." };

  const cleaned = cleanCategoryName(name);
  if (!cleaned.ok) return cleaned;

  const { data, error } = await supabase
    .from(TABLES[kind])
    .update({ name: cleaned.name, slug: cleaned.slug })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      error: error.code === "23505" ? DUPLICATE_MESSAGE : "Could not save the change.",
    };
  }
  if (!data) return { ok: false, error: "That category no longer exists." };

  updateTag(CATEGORY_KINDS[kind].tag);
  return { ok: true };
}

export async function deleteCategory(kind: string, id: string): Promise<Result> {
  const { supabase } = await requireAdmin();
  if (!isCategoryKind(kind)) return { ok: false, error: "Invalid category type." };
  if (!UUID_PATTERN.test(id)) return { ok: false, error: "Invalid category." };

  // Items in this category are kept; they simply become uncategorized.
  const { error } = await supabase.from(TABLES[kind]).delete().eq("id", id);
  if (error) return { ok: false, error: "Could not delete the category." };

  updateTag(CATEGORY_KINDS[kind].tag);
  return { ok: true };
}

export async function moveCategory(
  kind: string,
  id: string,
  direction: "up" | "down"
): Promise<Result> {
  const { supabase } = await requireAdmin();
  if (!isCategoryKind(kind)) return { ok: false, error: "Invalid category type." };
  if (!UUID_PATTERN.test(id)) return { ok: false, error: "Invalid category." };
  if (direction !== "up" && direction !== "down") {
    return { ok: false, error: "Invalid direction." };
  }

  const table = TABLES[kind];

  const { data: rows, error: listError } = await supabase
    .from(table)
    .select("id, sort_order")
    .order("sort_order")
    .order("name");

  if (listError || !rows) return { ok: false, error: "Could not reorder." };

  const index = rows.findIndex((row) => row.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= rows.length) return { ok: true };

  const reordered = [...rows];
  [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

  // Write sequential positions (only the rows that changed).
  const updates = reordered
    .map((row, position) =>
      row.sort_order === position
        ? null
        : supabase.from(table).update({ sort_order: position }).eq("id", row.id)
    )
    .filter((update) => update !== null);

  const results = await Promise.all(updates);
  if (results.some((result) => result.error)) {
    return { ok: false, error: "Could not reorder." };
  }

  updateTag(CATEGORY_KINDS[kind].tag);
  return { ok: true };
}