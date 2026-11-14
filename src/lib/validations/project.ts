import { z } from "zod";
import { slugify } from "@/lib/slug";

// What the form shows (everything is text, exactly as typed).
export type ProjectFormValues = {
  title: string;
  slug: string;
  category_id: string;
  description: string;
  business_problem: string;
  objectives: string;
  tools: string;
  dataset_description: string;
  analysis_process: string;
  key_findings: string;
  recommendations: string;
  github_url: string;
  project_date: string;
  is_featured: boolean;
  is_published: boolean;
};

// What a form action sends back to the form.
export type ProjectFormState = {
  attempt?: number;
  saved?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: ProjectFormValues;
};

// What is written to the database.
export type ProjectPayload = {
  title: string;
  slug: string;
  category_id: string | null;
  description: string;
  business_problem: string | null;
  objectives: string | null;
  tools: string[];
  dataset_description: string | null;
  analysis_process: string | null;
  key_findings: string | null;
  recommendations: string | null;
  github_url: string | null;
  project_date: string;
  is_featured: boolean;
  is_published: boolean;
};

export type ParsedProject =
  | { ok: true; data: ProjectPayload; values: ProjectFormValues }
  | {
      ok: false;
      fieldErrors: Record<string, string>;
      values: ProjectFormValues;
    };

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UUID_OR_EMPTY =
  /^$|^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_TOOLS = 20;
const MAX_TOOL_LENGTH = 40;

function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function longText(max: number) {
  return z.string().trim().max(max, `Keep this under ${max} characters.`);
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
    .min(1, "Enter a short description.")
    .max(2000, "Keep the description under 2000 characters."),
  business_problem: longText(10000),
  objectives: longText(10000),
  dataset_description: longText(10000),
  analysis_process: longText(10000),
  key_findings: longText(10000),
  recommendations: longText(10000),
  project_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date.")
    .refine(isRealDate, "Enter a valid date."),
});

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function parseTools(raw: string): { tools: string[]; error?: string } {
  const seen = new Set<string>();
  const tools: string[] = [];

  for (const part of raw.split(/[,\n]/)) {
    const tool = part.trim();
    if (!tool) continue;
    const key = tool.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tools.push(tool);
  }

  if (tools.length > MAX_TOOLS) {
    return { tools, error: `Use at most ${MAX_TOOLS} tools.` };
  }
  if (tools.some((tool) => tool.length > MAX_TOOL_LENGTH)) {
    return {
      tools,
      error: `Each tool name must be under ${MAX_TOOL_LENGTH} characters.`,
    };
  }
  return { tools };
}

function parseGithubUrl(raw: string): { url: string | null; error?: string } {
  const value = raw.trim();
  if (!value) return { url: null };
  if (value.length > 300) {
    return { url: null, error: "Keep the link under 300 characters." };
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { url: null, error: "The link must start with https:// or http://." };
    }
    return { url: parsed.toString() };
  } catch {
    return { url: null, error: "Enter a full link such as https://github.com/you/project." };
  }
}

export function parseProjectForm(formData: FormData): ParsedProject {
  const title = text(formData, "title");
  const typedSlug = text(formData, "slug").trim();

  const values: ProjectFormValues = {
    title,
    slug: typedSlug || slugify(title),
    category_id: text(formData, "category_id"),
    description: text(formData, "description"),
    business_problem: text(formData, "business_problem"),
    objectives: text(formData, "objectives"),
    tools: text(formData, "tools"),
    dataset_description: text(formData, "dataset_description"),
    analysis_process: text(formData, "analysis_process"),
    key_findings: text(formData, "key_findings"),
    recommendations: text(formData, "recommendations"),
    github_url: text(formData, "github_url"),
    project_date: text(formData, "project_date"),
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

  const toolsResult = parseTools(values.tools);
  if (toolsResult.error) fieldErrors.tools = toolsResult.error;

  const githubResult = parseGithubUrl(values.github_url);
  if (githubResult.error) fieldErrors.github_url = githubResult.error;

  if (!result.success || Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors, values };
  }

  const clean = result.data;
  const orNull = (value: string) => (value === "" ? null : value);

  return {
    ok: true,
    values,
    data: {
      title: clean.title,
      slug: clean.slug,
      category_id: orNull(clean.category_id),
      description: clean.description,
      business_problem: orNull(clean.business_problem),
      objectives: orNull(clean.objectives),
      tools: toolsResult.tools,
      dataset_description: orNull(clean.dataset_description),
      analysis_process: orNull(clean.analysis_process),
      key_findings: orNull(clean.key_findings),
      recommendations: orNull(clean.recommendations),
      github_url: githubResult.url,
      project_date: clean.project_date,
      is_featured: values.is_featured,
      is_published: values.is_published,
    },
  };
}

// Call only after the admin check, because it reads the current date.
export function emptyProjectForm(): ProjectFormValues {
  return {
    title: "",
    slug: "",
    category_id: "",
    description: "",
    business_problem: "",
    objectives: "",
    tools: "",
    dataset_description: "",
    analysis_process: "",
    key_findings: "",
    recommendations: "",
    github_url: "",
    project_date: new Date().toISOString().slice(0, 10),
    is_featured: false,
    is_published: false,
  };
}

type ProjectRowForForm = {
  title: string;
  slug: string;
  category_id: string | null;
  description: string;
  business_problem: string | null;
  objectives: string | null;
  tools: string[] | null;
  dataset_description: string | null;
  analysis_process: string | null;
  key_findings: string | null;
  recommendations: string | null;
  github_url: string | null;
  project_date: string;
  is_featured: boolean;
  is_published: boolean;
};

export function projectToFormValues(row: ProjectRowForForm): ProjectFormValues {
  return {
    title: row.title,
    slug: row.slug,
    category_id: row.category_id ?? "",
    description: row.description,
    business_problem: row.business_problem ?? "",
    objectives: row.objectives ?? "",
    tools: (row.tools ?? []).join(", "),
    dataset_description: row.dataset_description ?? "",
    analysis_process: row.analysis_process ?? "",
    key_findings: row.key_findings ?? "",
    recommendations: row.recommendations ?? "",
    github_url: row.github_url ?? "",
    project_date: row.project_date,
    is_featured: row.is_featured,
    is_published: row.is_published,
  };
}