import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export type ResumeProject = {
  id: string;
  slug: string;
  title: string;
  description: string;
  tools: string[];
};

// A few published projects for the resume page (featured ones first).
// Cached for a few hours; the admin refreshes it whenever projects change.
export async function getResumeProjects(): Promise<ResumeProject[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("projects");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("projects")
    .select("id, slug, title, description, tools")
    .eq("is_published", true)
    .order("is_featured", { ascending: false })
    .order("project_date", { ascending: false })
    .limit(4);

  if (error) throw new Error(`Could not load projects: ${error.message}`);
  return (data ?? []) as ResumeProject[];
}