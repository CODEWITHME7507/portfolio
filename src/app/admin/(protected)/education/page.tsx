import type { Metadata } from "next";
import EducationManager from "@/components/admin/education/EducationManager";
import { requireAdmin } from "@/lib/auth";
import { getAdminEducation } from "@/lib/data/admin-education";

export const metadata: Metadata = {
  title: "Education (admin)",
  robots: { index: false, follow: false },
};

export default async function AdminEducationPage() {
  const { supabase } = await requireAdmin();
  const entries = await getAdminEducation(supabase);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Education
      </h1>
      <p className="mt-2 text-muted">
        Your degrees and courses. They will appear on your About and Resume
        pages, in the order you set here.
      </p>

      <div className="mt-6">
        <EducationManager entries={entries} />
      </div>
    </div>
  );
}