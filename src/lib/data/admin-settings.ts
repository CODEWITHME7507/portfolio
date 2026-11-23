import type { SupabaseClient } from "@supabase/supabase-js";

export type AdminSettings = {
  site_title: string;
  site_description: string;
  hero_headline: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  youtube_url: string | null;
  contact_email: string | null;
  welcome_message: string;
  character_dialogues: string[];
};

export async function getAdminSettings(
  supabase: SupabaseClient
): Promise<AdminSettings | null> {
  const { data, error } = await supabase
    .from("website_settings")
    .select(
      "site_title, site_description, hero_headline, github_url, linkedin_url, youtube_url, contact_email, welcome_message, character_dialogues"
    )
    .eq("id", 1)
    .maybeSingle();

  if (error) throw new Error(`Could not load the settings: ${error.message}`);
  return (data as AdminSettings | null) ?? null;
}