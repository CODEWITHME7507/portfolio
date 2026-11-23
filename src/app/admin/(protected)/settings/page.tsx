import type { Metadata } from "next";
import SettingsForm from "@/components/admin/settings/SettingsForm";
import { requireAdmin } from "@/lib/auth";
import { getAdminSettings } from "@/lib/data/admin-settings";

export const metadata: Metadata = {
  title: "Settings (admin)",
  robots: { index: false, follow: false },
};

export default async function AdminSettingsPage() {
  const { supabase } = await requireAdmin();
  const settings = await getAdminSettings(supabase);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Settings</h1>
      <p className="mt-2 text-muted">
        Your site title, links and the messages shown by the welcome character.
        Your name, photo and biography are edited separately under Profile.
      </p>

      <div className="mt-6">
        <SettingsForm
          initial={{
            siteTitle: settings?.site_title ?? "My Portfolio",
            siteDescription: settings?.site_description ?? "",
            heroHeadline: settings?.hero_headline ?? "",
            githubUrl: settings?.github_url ?? "",
            linkedinUrl: settings?.linkedin_url ?? "",
            youtubeUrl: settings?.youtube_url ?? "",
            contactEmail: settings?.contact_email ?? "",
            welcomeMessage:
              settings?.welcome_message ?? "Hey! Welcome to my Portfolio! 👋",
            dialogues: (settings?.character_dialogues ?? []).join("\n"),
          }}
        />
      </div>
    </div>
  );
}