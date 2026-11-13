import Link from "next/link";
import Pagination from "@/components/ui/Pagination";
import {
  getProjectFilters,
  getProjects,
  PROJECT_SORTS,
  PROJECTS_PAGE_SIZE,
  type ProjectSort,
} from "@/lib/data/projects";
import ProjectCard from "./ProjectCard";
import ProjectFilters from "./ProjectFilters";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function ProjectsBrowser({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const raw = await searchParams;

  // Clean and limit everything that comes from the URL.
  const q = first(raw.q).trim().slice(0, 100);
  const category = first(raw.category).slice(0, 80);
  const tool = first(raw.tool).slice(0, 60);
  const sortParam = first(raw.sort);
  const sort: ProjectSort = Object.hasOwn(PROJECT_SORTS, sortParam)
    ? (sortParam as ProjectSort)
    : "featured";
  const requestedPage = Number.parseInt(first(raw.page), 10);
  const page =
    Number.isFinite(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, 1000)
      : 1;

  const filters = await getProjectFilters();
  const categoryId = filters.categories.find((c) => c.slug === category)?.id ?? null;

  const { projects, total } = await getProjects({ q, categoryId, tool, sort, page });
  const totalPages = Math.max(1, Math.ceil(total / PROJECTS_PAGE_SIZE));

  // Filters to keep when moving between pages (empty ones are dropped).
  const keepParams: Record<string, string> = {};
  if (q) keepParams.q = q;
  if (category) keepParams.category = category;
  if (tool) keepParams.tool = tool;
  if (sort !== "featured") keepParams.sort = sort;

  const firstShown = (page - 1) * PROJECTS_PAGE_SIZE + 1;
  const lastShown = firstShown + projects.length - 1;

  return (
    <>
      <ProjectFilters
        categories={filters.categories}
        tools={filters.tools}
        values={{ q, category, tool, sort }}
      />

      {projects.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="font-medium">No projects found.</p>
          <p className="mt-2 text-sm text-muted">
            Try a different search or remove a filter.
          </p>
          <Link href="/projects" className="mt-4 inline-block text-sm text-accent underline">
            Reset filters
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-6 text-sm text-muted" aria-live="polite">
            Showing {firstShown}–{lastShown} of {total}{" "}
            {total === 1 ? "project" : "projects"}
          </p>
          <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <li key={project.id} className="flex">
                <div className="flex-1">
                  <ProjectCard project={project} />
                </div>
              </li>
            ))}
          </ul>
          <Pagination
            page={page}
            totalPages={totalPages}
            basePath="/projects"
            params={keepParams}
          />
        </>
      )}
    </>
  );
}