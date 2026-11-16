import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectBySlug } from "@/lib/data/projects";
import { formatDate } from "@/lib/format";
import { publicMediaUrl } from "@/lib/storage";
import ProjectResources from "./ProjectResources";
import ViewTracker from "./ViewTracker";

function TextSection({ title, text }: { title: string; text: string | null }) {
  if (!text?.trim()) return null;
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-3 whitespace-pre-line leading-relaxed text-muted">{text}</p>
    </section>
  );
}

// Only allow normal web links.
function safeHttpUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

export default async function ProjectDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();

  const githubUrl = safeHttpUrl(project.github_url);

  return (
    <article>
      <ViewTracker slug={project.slug} />

      <Link href="/projects" className="text-sm text-accent hover:underline">
        ← All projects
      </Link>

      {project.category && (
        <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-accent">
          {project.category.name}
        </p>
      )}
      <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
        {project.title}
      </h1>
      <p className="mt-3 text-sm text-muted">
        {formatDate(project.project_date)} · {project.view_count}{" "}
        {project.view_count === 1 ? "view" : "views"}
      </p>

      {project.tools.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Tools used">
          {project.tools.map((tool) => (
            <li
              key={tool}
              className="rounded-full bg-surface-2 px-3 py-1 text-sm text-muted"
            >
              {tool}
            </li>
          ))}
        </ul>
      )}

      <p className="mt-8 whitespace-pre-line text-lg leading-relaxed">
        {project.description}
      </p>

      {githubUrl && (
        <a
          href={githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold transition hover:border-accent hover:text-accent"
        >
          View on GitHub
        </a>
      )}

      <TextSection title="Business problem" text={project.business_problem} />
      <TextSection title="Objectives" text={project.objectives} />
      <TextSection title="Dataset" text={project.dataset_description} />
      <TextSection title="Analysis process" text={project.analysis_process} />
      <TextSection title="Key findings" text={project.key_findings} />
      <TextSection title="Business recommendations" text={project.recommendations} />

      {project.images.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-semibold">Screenshots</h2>
          <ul className="mt-4 grid gap-6 sm:grid-cols-2">
            {project.images.map((image) => {
              const url = publicMediaUrl(image.storage_path);
              if (!url) return null;
              return (
                <li key={image.id}>
                  <div className="relative aspect-video overflow-hidden rounded-xl border border-border bg-surface">
                    <Image
                      src={url}
                      alt={image.alt_text ?? `Screenshot of ${project.title}`}
                      fill
                      unoptimized
                      sizes="(min-width: 640px) 50vw, 100vw"
                      className="object-contain"
                    />
                  </div>
                  {image.caption && (
                    <p className="mt-2 text-sm text-muted">{image.caption}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <ProjectResources projectId={project.id} />
    </article>
  );
}