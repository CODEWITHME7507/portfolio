import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/lib/format";
import { publicMediaUrl } from "@/lib/storage";
import type { ProjectSummary } from "@/types/content";

export default function ProjectCard({ project }: { project: ProjectSummary }) {
  const thumbnail = publicMediaUrl(project.thumbnail_path);
  const visibleTools = project.tools.slice(0, 4);
  const extraTools = project.tools.length - visibleTools.length;

  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition duration-200 hover:-translate-y-1 hover:border-accent hover:shadow-lg hover:shadow-brand/10">
      <div className="relative aspect-video bg-gradient-to-br from-surface-2 to-brand/20">
        {thumbnail ? (
          <Image
            src={thumbnail}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full items-center justify-center text-5xl font-bold text-accent/60"
          >
            {project.title.charAt(0)}
          </div>
        )}
        {project.is_featured && (
          <span className="absolute left-3 top-3 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white">
            Featured
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        {project.category && (
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            {project.category.name}
          </p>
        )}

        <h2 className="mt-1 text-lg font-semibold">
          {/* The ::after makes the whole card clickable */}
          <Link
            href={`/projects/${project.slug}`}
            className="after:absolute after:inset-0"
          >
            {project.title}
          </Link>
        </h2>

        <p className="mt-2 line-clamp-3 text-sm text-muted">
          {project.description}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {visibleTools.map((tool) => (
            <span
              key={tool}
              className="rounded-full bg-surface-2 px-2.5 py-1 text-xs text-muted"
            >
              {tool}
            </span>
          ))}
          {extraTools > 0 && (
            <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs text-muted">
              +{extraTools}
            </span>
          )}
        </div>

        <p className="mt-auto pt-4 text-xs text-muted">
          {formatDate(project.project_date)}
        </p>
      </div>
    </article>
  );
}