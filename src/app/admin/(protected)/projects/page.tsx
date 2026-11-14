import type { Metadata } from "next";
import Link from "next/link";
import ProjectsTable from "@/components/admin/projects/ProjectsTable";
import { requireAdmin } from "@/lib/auth";
import { getAdminProjects } from "@/lib/data/admin-projects";

export const metadata: Metadata = {
  title: "Projects (admin)",
  robots: { index: false, follow: false },
};

export default async function AdminProjectsPage() {
  const { supabase } = await requireAdmin();
  const projects = await getAdminProjects(supabase);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Projects
          </h1>
          <p className="mt-2 text-muted">
            Every project, including drafts that visitors cannot see.
          </p>
        </div>
        <Link
          href="/admin/projects/new"
          className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
        >
          New project
        </Link>
      </div>

      <div className="mt-6">
        {projects.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="font-medium">No projects yet.</p>
          </div>
        ) : (
          <ProjectsTable projects={projects} />
        )}
      </div>
    </div>
  );
}