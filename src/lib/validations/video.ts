import { z } from "zod";
import { slugify } from "@/lib/slug";
import { parseYoutubeInput } from "@/lib/youtube-parse";

// What the form shows (everything is text, exactly as typed).
export type VideoFormValues = {
  title: string;
  slug: string;
  category_id: string;
  description: string;
  youtube_url: string;
  published_at: string;
  is_featured: boolean;
  is_published: boolean;
};

// What a form action sends back to the form.
export type VideoFormState = {
  attempt?: number;
  saved?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: VideoFormValues;
};

// What is written to the database.
export type VideoPayload = {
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

export type ParsedVideo =
  | { ok: true; data: VideoPayload; values: VideoFormValues }
  | {
      ok: false;
      fieldErrors: Record<string, string>;
      values: VideoFormValues;
    };

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UUID_OR_EMPTY =
  /^$|^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const schema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a title.")
    .max(150, "Keep the title under 150 characters."),
  slug: z
    .string()
    .trim()
    .min(1, "Enter a web address.")
    .max(80, "Keep the web address under 80 characters.")
    .regex(SLUG_PATTERN, "Use only lowercase letters, numbers and single hyphens."),
  category_id: z.string().trim().regex(UUID_OR_EMPTY, "Choose a valid category."),
  description: z
    .string()
    .trim()
    .max(5000, "Keep the description under 5000 characters."),
  published_at: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date.")
    .refine(isRealDate, "Enter a valid date."),
});

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export function parseVideoForm(formData: FormData): ParsedVideo {
  const title = text(formData, "title");
  const typedSlug = text(formData, "slug").trim();

  const values: VideoFormValues = {
    title,
    slug: typedSlug || slugify(title),
    category_id: text(formData, "category_id"),
    description: text(formData, "description"),
    youtube_url: text(formData, "youtube_url"),
    published_at: text(formData, "published_at"),
    is_featured: formData.get("is_featured") === "on",
    is_published: formData.get("is_published") === "on",
  };

  const fieldErrors: Record<string, string> = {};

  const result = schema.safeParse(values);
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = String(issue.path[0] ?? "form");
      if (!(field in fieldErrors)) fieldErrors[field] = issue.message;
    }
  }

  const youtube = values.youtube_url.trim() ? parseYoutubeInput(values.youtube_url) : null;
  if (!values.youtube_url.trim()) {
    fieldErrors.youtube_url = "Enter a YouTube link.";
  } else if (!youtube) {
    fieldErrors.youtube_url =
      "That is not a valid YouTube link. Paste a link such as https://www.youtube.com/watch?v=... or https://youtu.be/...";
  } else {
    // Show the cleaned-up link back to the admin.
    values.youtube_url = youtube.canonicalUrl;
  }

  if (!result.success || !youtube || Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors, values };
  }

  const clean = result.data;

  return {
    ok: true,
    values,
    data: {
      title: clean.title,
      slug: clean.slug,
      category_id: clean.category_id === "" ? null : clean.category_id,
      description: clean.description,
      youtube_url: youtube.canonicalUrl,
      youtube_id: youtube.id,
      published_at: `${clean.published_at}T00:00:00.000Z`,
      is_featured: values.is_featured,
      is_published: values.is_published,
    },
  };
}

// Call only after the admin check, because it reads the current date.
export function emptyVideoForm(): VideoFormValues {
  return {
    title: "",
    slug: "",
    category_id: "",
    description: "",
    youtube_url: "",
    published_at: new Date().toISOString().slice(0, 10),
    is_featured: false,
    is_published: false,
  };
}

type VideoRowForForm = {
  title: string;
  slug: string;
  category_id: string | null;
  description: string;
  youtube_url: string;
  published_at: string;
  is_featured: boolean;
  is_published: boolean;
};

export function videoToFormValues(row: VideoRowForForm): VideoFormValues {
  return {
    title: row.title,
    slug: row.slug,
    category_id: row.category_id ?? "",
    description: row.description,
    youtube_url: row.youtube_url,
    published_at: row.published_at.slice(0, 10),
    is_featured: row.is_featured,
    is_published: row.is_published,
  };
}