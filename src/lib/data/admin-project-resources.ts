import type { SupabaseClient } from "@supabase/supabase-js";
import type { ResourceKind } from "@/lib/validations/resource";

export type AdminResource = {
  id: string;
  title: string;
  kind: ResourceKind;
  file_name: string | null;
  file_size_bytes: number | null;
  download_count: number;
};

export async function getAdminProjectResources(
  supabase: SupabaseClient,
  projectId: string
): Promise<AdminResource[]> {
  const { data, error } = await supabase
    .from("project_resources")
    .select("id, title, kind, file_name, file_size_bytes, download_count")
    .eq("project_id", projectId)
    .order("created_at");

  if (error) throw new Error(`Could not load the project files: ${error.message}`);
  return (data ?? []) as AdminResource[];
}