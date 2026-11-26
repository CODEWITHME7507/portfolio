import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export type PublicEducation = {
  id: string;
  institution: string;
  degree: string;
  field_of_study: string | null;
  start_date: string | null;
  end_date: string | null;
  description: string | null;
};

// Published entries only (Row Level Security enforces it), in the order set
// in the admin. Cached for a few hours; the admin refreshes it on every save.
export async function getPublicEducation(): Promise<PublicEducation[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("education");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("education")
    .select("id, institution, degree, field_of_study, start_date, end_date, description")
    .eq("is_published", true)
    .order("sort_order")
    .order("created_at");

  if (error) throw new Error(`Could not load education: ${error.message}`);
  return (data ?? []) as PublicEducation[];
}