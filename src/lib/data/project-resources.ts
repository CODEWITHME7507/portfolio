import { createPublicClient } from "@/lib/supabase/public";

export type PublicProjectResource = {
  id: string;
  title: string;
  kind: "documentation" | "dataset" | "other";
  file_name: string | null;
  file_size_bytes: number | null;
  download_count: number;
};

// The storage path (file_path) is deliberately NOT selected here.
// Visitors never see it; downloads go through
// /api/projects/resources/[id]/download.
export async function getPublicProjectResources(
  projectId: string
): Promise<PublicProjectResource[]> {
  const supabase = createPublicClient();

  const { data, error } = await supabase
    .from("project_resources")
    .select("id, title, kind, file_name, file_size_bytes, download_count")
    .eq("project_id", projectId)
    .order("created_at");

  if (error) throw new Error(`Could not load project files: ${error.message}`);
  return (data ?? []) as PublicProjectResource[];
}