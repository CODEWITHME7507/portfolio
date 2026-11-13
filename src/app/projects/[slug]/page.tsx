import { Suspense } from "react";
import ProjectDetail from "@/components/projects/ProjectDetail";

export default function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Suspense fallback={<p className="text-muted" aria-busy="true">Loading project…</p>}>
        <ProjectDetail params={params} />
      </Suspense>
    </div>
  );
}