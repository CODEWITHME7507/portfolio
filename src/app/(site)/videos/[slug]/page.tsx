import { Suspense } from "react";
import VideoDetail from "@/components/videos/VideoDetail";

export default function VideoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Suspense fallback={<p className="text-muted" aria-busy="true">Loading video…</p>}>
        <VideoDetail params={params} />
      </Suspense>
    </div>
  );
}