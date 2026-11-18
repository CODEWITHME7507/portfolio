import type { Metadata } from "next";
import SkillsManager from "@/components/admin/skills/SkillsManager";
import { requireAdmin } from "@/lib/auth";
import { getAdminSkills } from "@/lib/data/admin-skills";

export const metadata: Metadata = {
  title: "Skills (admin)",
  robots: { index: false, follow: false },
};

export default async function AdminSkillsPage() {
  const { supabase } = await requireAdmin();
  const skills = await getAdminSkills(supabase);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Skills</h1>
      <p className="mt-2 text-muted">
        Add, edit, reorder and remove the skills shown on your Skills page. Each
        skill has an honest level (Learning, Beginner, Intermediate or Advanced)
        instead of a made-up percentage.
      </p>

      <div className="mt-6">
        <SkillsManager skills={skills} />
      </div>
    </div>
  );
}