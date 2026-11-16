import { formatFileSize } from "@/lib/file-size";
import { getPublicProjectResources } from "@/lib/data/project-resources";

const KIND_LABELS = {
  documentation: "Documentation",
  dataset: "Dataset",
  other: "File",
} as const;

export default async function ProjectResources({
  projectId,
}: {
  projectId: string;
}) {
  const resources = await getPublicProjectResources(projectId);
  if (resources.length === 0) return null;

  return (
    <section className="mt-10" aria-labelledby="downloads-heading">
      <h2 id="downloads-heading" className="text-xl font-semibold">
        Downloads
      </h2>
      <ul className="mt-4 space-y-3">
        {resources.map((resource) => {
          const size = formatFileSize(resource.file_size_bytes);
          const details = [
            KIND_LABELS[resource.kind],
            resource.file_name,
            size,
            `${resource.download_count} ${
              resource.download_count === 1 ? "download" : "downloads"
            }`,
          ]
            .filter(Boolean)
            .join(" · ");

          return (
            <li
              key={resource.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4"
            >
              <div className="min-w-0">
                <p className="font-medium">{resource.title}</p>
                <p className="mt-1 break-words text-xs text-muted">{details}</p>
              </div>
              {/* A plain link (not Next.js Link) so nothing is fetched ahead of time */}
              <a
                href={`/api/projects/resources/${resource.id}/download`}
                aria-label={`Download ${resource.title}`}
                className="inline-flex items-center justify-center rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
              >
                Download
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}