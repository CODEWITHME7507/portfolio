import { cacheLife, cacheTag } from "next/cache";
import { safeHttpUrl } from "@/lib/safe-url";
import { siteConfig } from "@/lib/site";
import { publicMediaUrl } from "@/lib/storage";
import { createPublicClient } from "@/lib/supabase/public";

export type SiteInfo = {
  name: string;
  initials: string;
  role: string;
  tagline: string;
  bio: string;
  description: string;
  avatarUrl: string | null;
  location: string | null;
  email: string | null;
  socials: {
    github: string | null;
    linkedin: string | null;
    youtube: string | null;
  };
  welcomeMessage: string;
  dialogues: string[];
  about: {
    intro: string | null;
    interests: string | null;
    objectives: string | null;
    background: string | null;
    journey: string | null;
    goals: string | null;
  };
};

function initialsOf(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  return letters || "?";
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

// Your name, photo, bio, links and messages, read from the database.
// Anything not filled in yet falls back to the placeholders in src/lib/site.ts.
// Cached for a few hours; the admin refreshes it immediately on every save.
export async function getSiteInfo(): Promise<SiteInfo> {
  "use cache";
  cacheLife("hours");
  cacheTag("profile", "settings");

  const supabase = createPublicClient();

  const [profileResult, settingsResult] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "full_name, headline, bio, location, avatar_path, about_intro, professional_interests, career_objectives, technical_background, learning_journey, future_goals"
      )
      .eq("is_admin", true)
      .limit(1)
      .maybeSingle(),
    supabase
      .from("website_settings")
      .select(
        "site_title, site_description, hero_headline, github_url, linkedin_url, youtube_url, contact_email, welcome_message, character_dialogues"
      )
      .eq("id", 1)
      .maybeSingle(),
  ]);

  if (profileResult.error) {
    throw new Error(`Could not load the profile: ${profileResult.error.message}`);
  }
  if (settingsResult.error) {
    throw new Error(`Could not load the settings: ${settingsResult.error.message}`);
  }

  const profile = profileResult.data;
  const settings = settingsResult.data;

  const name = text(profile?.full_name) ?? siteConfig.name;

  return {
    name,
    initials: initialsOf(name),
    role: text(profile?.headline) ?? siteConfig.role,
    tagline: text(settings?.hero_headline) ?? siteConfig.headline,
    bio: text(profile?.bio) ?? siteConfig.bio,
    description: text(settings?.site_description) ?? siteConfig.description,
    avatarUrl: publicMediaUrl(profile?.avatar_path),
    location: text(profile?.location),
    email: text(settings?.contact_email),
    socials: {
      github: safeHttpUrl(settings?.github_url),
      linkedin: safeHttpUrl(settings?.linkedin_url),
      youtube: safeHttpUrl(settings?.youtube_url),
    },
    welcomeMessage:
      text(settings?.welcome_message) ?? "Hey! Welcome to my Portfolio! 👋",
    dialogues: Array.isArray(settings?.character_dialogues)
      ? (settings.character_dialogues as string[])
      : [],
    about: {
      intro: text(profile?.about_intro),
      interests: text(profile?.professional_interests),
      objectives: text(profile?.career_objectives),
      background: text(profile?.technical_background),
      journey: text(profile?.learning_journey),
      goals: text(profile?.future_goals),
    },
  };
}