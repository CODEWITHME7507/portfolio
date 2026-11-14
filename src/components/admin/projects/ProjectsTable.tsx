import Link from "next/link";
import {
  deleteProject,
  setProjectPublished,
} from "@/app/admin/(protected)/projects/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import type { AdminProjectRow } from "@/lib/data/admin-projects";
import { formatDate } from "@/lib/format";

export default function ProjectsTable({
  projects,
}: {
  projects: AdminProjectRow[];
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full min-w-[56rem] text-left text-sm">
        <thead className="text-xs uppercase tracking-wider text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Project</th>
            <th scope="col" className="px-4 py-3 font-semibold">Category</th>
            <th scope="col" className="px-4 py-3 font-semibold">Status</th>
            <th scope="col" className="px-4 py-3 font-semibold">Featured</th>
            <th scope="col" className="px-4 py-3 font-semibold">Date</th>
            <th scope="col" className="px-4 py-3 font-semibold">Views</th>
            <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {projects.map((project) => (
            <tr key={project.id} className="border-t border-border align-top">
              <td className="px-4 py-3">
                <p className="font-medium">{project.title}</p>
                <p className="text-xs text-muted">/{project.slug}</p>
              </td>
              <td className="px-4 py-3 text-muted">
                {project.category?.name ?? "—"}
              </td>
              <td className="px-4 py-3">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    project.is_published
                      ? "bg-green-500/15 text-green-500"
                      : "bg-surface-2 text-muted"
                  }`}
                >
                  {project.is_published ? "Published" : "Draft"}
                </span>
              </td>
              <td className="px-4 py-3 text-muted">
                {project.is_featured ? "Yes" : "No"}
              </td>
              <td className="px-4 py-3 text-muted">
                {formatDate(project.project_date)}
              </td>
              <td className="px-4 py-3 text-muted">{project.view_count}</td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/projects/${project.id}`}
                    className="rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
                  >
                    Edit
                  </Link>
                  <form
                    action={setProjectPublished.bind(
                      null,
                      project.id,
                      !project.is_published
                    )}
                  >
                    <button
                      type="submit"
                      className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition hover:border-accent hover:text-accent"
                    >
                      {project.is_published ? "Unpublish" : "Publish"}
                    </button>
                  </form>
                  <DeleteButton
                    action={deleteProject.bind(null, project.id)}
                    confirmMessage={`Delete “${project.title}” permanently? Its images and files will be deleted too. This cannot be undone.`}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}