import type { SupabaseClient } from "@supabase/supabase-js";

export type AdminProjectRow = {
  id: string;
  title: string;
  slug: string;
  is_published: boolean;
  is_featured: boolean;
  project_date: string;
  view_count: number;
  created_at: string;
  category: { name: string } | null;
};

export type AdminProjectDetail = {
  id: string;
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

// Admin view: includes drafts. Row Level Security still checks the admin login.
export async function getAdminProjects(
  supabase: SupabaseClient
): Promise<AdminProjectRow[]> {
  const { data, error } = await supabase
    .from("projects")
    .select(
      "id, title, slug, is_published, is_featured, project_date, view_count, created_at, category:project_categories(name)"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) throw new Error(`Could not load projects: ${error.message}`);
  return (data ?? []) as unknown as AdminProjectRow[];
}

export async function getAdminProject(
  supabase: SupabaseClient,
  id: string
): Promise<AdminProjectDetail | null> {
  const { data, error } = await supabase
    .from("projects")
    .select(
      "id, title, slug, category_id, description, business_problem, objectives, tools, dataset_description, analysis_process, key_findings, recommendations, github_url, project_date, is_featured, is_published"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Could not load the project: ${error.message}`);
  return (data as AdminProjectDetail | null) ?? null;
}

export async function getProjectCategoryOptions(
  supabase: SupabaseClient
): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase
    .from("project_categories")
    .select("id, name")
    .order("sort_order");

  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return (data ?? []) as { id: string; name: string }[];
}