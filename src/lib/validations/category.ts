import { slugify } from "@/lib/slug";

// Shared by the categories screen (browser) and the save actions (server).
// The database table names live only on the server.

export const CATEGORY_KINDS = {
  project: { label: "Project categories", items: "projects", tag: "projects" },
  video: { label: "Video categories", items: "videos", tag: "videos" },
  note: { label: "Note categories", items: "notes", tag: "notes" },
} as const;

export type CategoryKind = keyof typeof CATEGORY_KINDS;

export const MAX_CATEGORY_NAME_LENGTH = 60;
export const MAX_CATEGORIES_PER_KIND = 50;

export function isCategoryKind(value: string): value is CategoryKind {
  return Object.hasOwn(CATEGORY_KINDS, value);
}

export type CleanedCategory =
  | { ok: true; name: string; slug: string }
  | { ok: false; error: string };

export function cleanCategoryName(raw: string): CleanedCategory {
  const name = raw.trim().replace(/\s+/g, " ");
  if (!name) return { ok: false, error: "Enter a name." };
  if (name.length > MAX_CATEGORY_NAME_LENGTH) {
    return {
      ok: false,
      error: `Keep the name under ${MAX_CATEGORY_NAME_LENGTH} characters.`,
    };
  }
  const slug = slugify(name);
  if (!slug) {
    return { ok: false, error: "Use at least one letter or number in the name." };
  }
  return { ok: true, name, slug };
}