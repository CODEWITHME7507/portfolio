import type { Metadata } from "next";
import Link from "next/link";
import { createProject } from "@/app/admin/(protected)/projects/actions";
import ProjectForm from "@/components/admin/projects/ProjectForm";
import { requireAdmin } from "@/lib/auth";
import { getProjectCategoryOptions } from "@/lib/data/admin-projects";
import { emptyProjectForm } from "@/lib/validations/project";

export const metadata: Metadata = {
  title: "New project (admin)",
  robots: { index: false, follow: false },
};

export default async function NewProjectPage() {
  const { supabase } = await requireAdmin();
  const categories = await getProjectCategoryOptions(supabase);

  return (
    <div>
      <Link href="/admin/projects" className="text-sm text-accent hover:underline">
        ← All projects
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
        New project
      </h1>
      <p className="mt-2 text-muted">
        Screenshots, a thumbnail and downloadable files can be added after the
        project is saved.
      </p>

      <div className="mt-6">
        <ProjectForm
          action={createProject}
          initial={emptyProjectForm()}
          categories={categories}
          submitLabel="Create project"
        />
      </div>
    </div>
  );
}