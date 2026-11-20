import type { SupabaseClient } from "@supabase/supabase-js";

export type AdminEducation = {
  id: string;
  institution: string;
  degree: string;
  field_of_study: string | null;
  start_date: string | null;
  end_date: string | null;
  description: string | null;
  sort_order: number;
  is_published: boolean;
};

// Admin view: includes unpublished entries. Row Level Security still checks the admin login.
export async function getAdminEducation(
  supabase: SupabaseClient
): Promise<AdminEducation[]> {
  const { data, error } = await supabase
    .from("education")
    .select(
      "id, institution, degree, field_of_study, start_date, end_date, description, sort_order, is_published"
    )
    .order("sort_order")
    .order("created_at")
    .limit(100);

  if (error) throw new Error(`Could not load education: ${error.message}`);
  return (data ?? []) as AdminEducation[];
}