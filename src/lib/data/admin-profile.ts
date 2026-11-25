import type { SupabaseClient } from "@supabase/supabase-js";

export type AdminProfile = {
  full_name: string;
  headline: string | null;
  bio: string | null;
  location: string | null;
  avatar_path: string | null;
  about_intro: string | null;
  professional_interests: string | null;
  career_objectives: string | null;
  technical_background: string | null;
  learning_journey: string | null;
  future_goals: string | null;
};

// The owner's own profile row (its ID is the same as the login's ID).
export async function getAdminProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<AdminProfile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "full_name, headline, bio, location, avatar_path, about_intro, professional_interests, career_objectives, technical_background, learning_journey, future_goals"
    )
    .eq("id", userId)
    .maybeSingle();

  if (error) throw new Error(`Could not load the profile: ${error.message}`);
  return (data as AdminProfile | null) ?? null;
}