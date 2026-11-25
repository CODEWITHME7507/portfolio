import type { Metadata } from "next";
import ProfileForm from "@/components/admin/profile/ProfileForm";
import { requireAdmin } from "@/lib/auth";
import { getAdminProfile } from "@/lib/data/admin-profile";
import { publicMediaUrl } from "@/lib/storage";

export const metadata: Metadata = {
  title: "Profile (admin)",
  robots: { index: false, follow: false },
};

export default async function AdminProfilePage() {
  const { supabase, userId } = await requireAdmin();
  const profile = await getAdminProfile(supabase, userId);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Profile</h1>
      <p className="mt-2 text-muted">
        Your name, photo and the text about you. The home page uses your name,
        headline, photo and short bio. The About page uses the longer sections.
      </p>

      <div className="mt-6">
        <ProfileForm
          initial={{
            fullName: profile?.full_name ?? "",
            headline: profile?.headline ?? "",
            bio: profile?.bio ?? "",
            location: profile?.location ?? "",
            aboutIntro: profile?.about_intro ?? "",
            professionalInterests: profile?.professional_interests ?? "",
            careerObjectives: profile?.career_objectives ?? "",
            technicalBackground: profile?.technical_background ?? "",
            learningJourney: profile?.learning_journey ?? "",
            futureGoals: profile?.future_goals ?? "",
          }}
          currentAvatarUrl={publicMediaUrl(profile?.avatar_path)}
        />
      </div>
    </div>
  );
}