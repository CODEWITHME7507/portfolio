import type { SupabaseClient } from "@supabase/supabase-js";
import type { SkillLevel } from "@/lib/validations/skill";

export type AdminSkill = {
  id: string;
  category: string;
  name: string;
  proficiency: SkillLevel;
  description: string | null;
  sort_order: number;
  is_published: boolean;
};

// Admin view: includes unpublished skills. Row Level Security still checks the admin login.
export async function getAdminSkills(
  supabase: SupabaseClient
): Promise<AdminSkill[]> {
  const { data, error } = await supabase
    .from("skills")
    .select("id, category, name, proficiency, description, sort_order, is_published")
    .order("sort_order")
    .order("created_at")
    .limit(500);

  if (error) throw new Error(`Could not load skills: ${error.message}`);
  return (data ?? []) as AdminSkill[];
}