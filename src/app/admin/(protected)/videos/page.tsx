import type { Metadata } from "next";
import Link from "next/link";
import VideosTable from "@/components/admin/videos/VideosTable";
import { requireAdmin } from "@/lib/auth";
import { getAdminVideos } from "@/lib/data/admin-videos";

export const metadata: Metadata = {
  title: "Videos (admin)",
  robots: { index: false, follow: false },
};

export default async function AdminVideosPage() {
  const { supabase } = await requireAdmin();
  const videos = await getAdminVideos(supabase);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Videos
          </h1>
          <p className="mt-2 text-muted">
            Every video, including drafts that visitors cannot see.
          </p>
        </div>
        <Link
          href="/admin/videos/new"
          className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
        >
          New video
        </Link>
      </div>

      <div className="mt-6">
        {videos.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="font-medium">No videos yet.</p>
          </div>
        ) : (
          <VideosTable videos={videos} />
        )}
      </div>
    </div>
  );
}