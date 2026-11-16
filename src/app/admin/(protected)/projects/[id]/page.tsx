import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateProject } from "@/app/admin/(protected)/projects/actions";
import ProjectForm from "@/components/admin/projects/ProjectForm";
import ResourcesManager from "@/components/admin/projects/ResourcesManager";
import ScreenshotsManager from "@/components/admin/projects/ScreenshotsManager";
import ThumbnailUploader from "@/components/admin/projects/ThumbnailUploader";
import { requireAdmin } from "@/lib/auth";
import { getAdminProjectResources } from "@/lib/data/admin-project-resources";
import {
  getProjectScreenshots,
  getProjectThumbnailPath,
} from "@/lib/data/admin-project-media";
import {
  getAdminProject,
  getProjectCategoryOptions,
} from "@/lib/data/admin-projects";
import { projectToFormValues } from "@/lib/validations/project";

export const metadata: Metadata = {
  title: "Edit project (admin)",
  robots: { index: false, follow: false },
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  const [project, categories, thumbnailPath, screenshots, resources, query] =
    await Promise.all([
      getAdminProject(supabase, id),
      getProjectCategoryOptions(supabase),
      getProjectThumbnailPath(supabase, id),
      getProjectScreenshots(supabase, id),
      getAdminProjectResources(supabase, id),
      searchParams,
    ]);
  if (!project) notFound();

  const justCreated = query.created === "1";

  return (
    <div>
      <Link href="/admin/projects" className="text-sm text-accent hover:underline">
        ← All projects
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
        Edit project
      </h1>
      <p className="mt-2 text-muted">
        {project.title}
        {project.is_published && (
          <>
            {" · "}
            <Link
              href={`/projects/${project.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:underline"
            >
              View on site
            </Link>
          </>
        )}
      </p>

      {justCreated && (
        <p role="status" className="mt-4 rounded-xl border border-green-500/40 bg-green-500/10 p-3 text-sm text-green-500">
          Project created. You can keep editing below.
        </p>
      )}

      <section
        aria-labelledby="thumbnail-heading"
        className="mt-6 rounded-2xl border border-border bg-surface p-5"
      >
        <h2 id="thumbnail-heading" className="text-sm font-semibold">
          Thumbnail
        </h2>
        <ThumbnailUploader projectId={project.id} thumbnailPath={thumbnailPath} />
      </section>

      <section
        aria-labelledby="screenshots-heading"
        className="mt-6 rounded-2xl border border-border bg-surface p-5"
      >
        <h2 id="screenshots-heading" className="text-sm font-semibold">
          Screenshots
        </h2>
        <p className="mt-1 text-sm text-muted">
          Shown on the project page in this order, each with its caption.
        </p>
        <ScreenshotsManager projectId={project.id} images={screenshots} />
      </section>

      <section
        aria-labelledby="files-heading"
        className="mt-6 rounded-2xl border border-border bg-surface p-5"
      >
        <h2 id="files-heading" className="text-sm font-semibold">
          Downloadable files
        </h2>
        <p className="mt-1 text-sm text-muted">
          Datasets and documentation that visitors can download from the project
          page. Files of draft projects stay hidden.
        </p>
        <ResourcesManager projectId={project.id} resources={resources} />
      </section>

      <div className="mt-6">
        <ProjectForm
          action={updateProject.bind(null, project.id)}
          initial={projectToFormValues(project)}
          categories={categories}
          submitLabel="Save changes"
        />
      </div>
    </div>
  );
}