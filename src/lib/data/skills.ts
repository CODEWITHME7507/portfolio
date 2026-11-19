import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { SkillLevel } from "@/lib/validations/skill";

export type PublicSkill = {
  id: string;
  name: string;
  proficiency: SkillLevel;
  description: string | null;
};

export type PublicSkillGroup = {
  category: string;
  skills: PublicSkill[];
};

// Published skills only (Row Level Security enforces it), grouped by category.
// The result is cached for a few hours. The admin screen refreshes it
// immediately whenever a skill changes.
export async function getPublicSkillGroups(): Promise<PublicSkillGroup[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("skills");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("skills")
    .select("id, category, name, proficiency, description")
    .eq("is_published", true)
    .order("sort_order")
    .order("created_at");

  if (error) throw new Error(`Could not load skills: ${error.message}`);

  // Groups appear in the order their first skill appears.
  const groups: PublicSkillGroup[] = [];
  for (const row of data ?? []) {
    let group = groups.find((item) => item.category === row.category);
    if (!group) {
      group = { category: row.category as string, skills: [] };
      groups.push(group);
    }
    group.skills.push({
      id: row.id as string,
      name: row.name as string,
      proficiency: row.proficiency as SkillLevel,
      description: (row.description as string | null) ?? null,
    });
  }

  return groups;
}