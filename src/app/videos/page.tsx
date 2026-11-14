import type { Metadata } from "next";
import { Suspense } from "react";
import VideosBrowser from "@/components/videos/VideosBrowser";

export const metadata: Metadata = {
  title: "Videos",
  description:
    "Video tutorials and walkthroughs on Excel, SQL, Power BI, Python and data analytics.",
};

export default function VideosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Videos</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Tutorials and walkthroughs. Search by topic or filter by category.
      </p>

      <div className="mt-8">
        <Suspense fallback={<p className="text-muted" aria-busy="true">Loading videos…</p>}>
          <VideosBrowser searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}