import type { Metadata } from "next";
import Link from "next/link";
import { createVideo } from "@/app/admin/(protected)/videos/actions";
import VideoForm from "@/components/admin/videos/VideoForm";
import { requireAdmin } from "@/lib/auth";
import { getVideoCategoryOptions } from "@/lib/data/admin-videos";
import { emptyVideoForm } from "@/lib/validations/video";

export const metadata: Metadata = {
  title: "New video (admin)",
  robots: { index: false, follow: false },
};

export default async function NewVideoPage() {
  const { supabase } = await requireAdmin();
  const categories = await getVideoCategoryOptions(supabase);

  return (
    <div>
      <Link href="/admin/videos" className="text-sm text-accent hover:underline">
        ← All videos
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
        New video
      </h1>
      <p className="mt-2 text-muted">
        Paste a YouTube link. The thumbnail and player come from YouTube, so
        nothing needs to be uploaded.
      </p>

      <div className="mt-6">
        <VideoForm
          action={createVideo}
          initial={emptyVideoForm()}
          categories={categories}
          submitLabel="Create video"
        />
      </div>
    </div>
  );
}