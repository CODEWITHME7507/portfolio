import type { Metadata } from "next";
import { Suspense } from "react";
import ProjectsBrowser from "@/components/projects/ProjectsBrowser";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Data analytics projects in Excel, SQL, Power BI, Python and statistics.",
};

export default function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Projects</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Search and filter my data analytics work by category, tool and date.
      </p>

      <div className="mt-8">
        <Suspense fallback={<p className="text-muted" aria-busy="true">Loading projects…</p>}>
          <ProjectsBrowser searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}