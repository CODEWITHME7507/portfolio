import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type {
  CategoryRef,
  ProjectFull,
  ProjectImage,
  ProjectSummary,
} from "@/types/content";

export const PROJECTS_PAGE_SIZE = 9;

export const PROJECT_SORTS = {
  featured: "Featured first",
  newest: "Newest",
  oldest: "Oldest",
  popular: "Most viewed",
  title: "Title A–Z",
} as const;

export type ProjectSort = keyof typeof PROJECT_SORTS;

export type ProjectQuery = {
  q: string;
  categoryId: string | null;
  tool: string;
  sort: ProjectSort;
  page: number;
};

const SUMMARY_COLUMNS =
  "id, slug, title, description, thumbnail_path, tools, project_date, is_featured, view_count, category:project_categories(name, slug)";

// Categories and technologies for the filter dropdowns (cached for a few minutes).
export async function getProjectFilters() {
  "use cache";
  cacheLife("minutes");
  cacheTag("projects");

  const supabase = createPublicClient();
  const [categoriesResult, toolsResult] = await Promise.all([
    supabase
      .from("project_categories")
      .select("id, name, slug")
      .order("sort_order"),
    supabase.from("projects").select("tools").eq("is_published", true),
  ]);

  if (categoriesResult.error) {
    throw new Error(`Could not load categories: ${categoriesResult.error.message}`);
  }
  if (toolsResult.error) {
    throw new Error(`Could not load tools: ${toolsResult.error.message}`);
  }

  const categories = (categoriesResult.data ?? []) as CategoryRef[];
  const tools = Array.from(
    new Set(
      (toolsResult.data ?? []).flatMap(
        (row: { tools: string[] | null }) => row.tools ?? []
      )
    )
  ).sort((a, b) => a.localeCompare(b));

  return { categories, tools };
}

export async function getProjects(query: ProjectQuery) {
  const supabase = createPublicClient();
  const from = (query.page - 1) * PROJECTS_PAGE_SIZE;
  const to = from + PROJECTS_PAGE_SIZE - 1;

  let request = supabase
    .from("projects")
    .select(SUMMARY_COLUMNS, { count: "exact" })
    .eq("is_published", true);

  if (query.q) {
    request = request.textSearch("search_vector", query.q, {
      type: "websearch",
      config: "english",
    });
  }
  if (query.categoryId) request = request.eq("category_id", query.categoryId);
  if (query.tool) request = request.contains("tools", [query.tool]);

  switch (query.sort) {
    case "newest":
      request = request
        .order("project_date", { ascending: false })
        .order("created_at", { ascending: false });
      break;
    case "oldest":
      request = request
        .order("project_date", { ascending: true })
        .order("created_at", { ascending: true });
      break;
    case "popular":
      request = request
        .order("view_count", { ascending: false })
        .order("project_date", { ascending: false });
      break;
    case "title":
      request = request.order("title", { ascending: true });
      break;
    default:
      request = request
        .order("is_featured", { ascending: false })
        .order("project_date", { ascending: false });
  }

  const { data, count, error } = await request.range(from, to);

  // PGRST103 = the requested page is beyond the last row.
  if (error?.code === "PGRST103") return { projects: [], total: 0 };
  if (error) throw new Error(`Could not load projects: ${error.message}`);

  return {
    projects: (data ?? []) as unknown as ProjectSummary[],
    total: count ?? 0,
  };
}

export async function getProjectBySlug(slug: string): Promise<ProjectFull | null> {
  const supabase = createPublicClient();

  const { data, error } = await supabase
    .from("projects")
    .select(
      `${SUMMARY_COLUMNS}, business_problem, objectives, dataset_description, analysis_process, key_findings, recommendations, github_url, images:project_images(id, storage_path, alt_text, caption, sort_order)`
    )
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error) throw new Error(`Could not load project: ${error.message}`);
  if (!data) return null;

  const project = data as unknown as Omit<ProjectFull, "images"> & {
    images: (ProjectImage & { sort_order: number })[] | null;
  };

  return {
    ...project,
    images: [...(project.images ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order
    ),
  };
}