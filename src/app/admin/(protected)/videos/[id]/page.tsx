import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateVideo } from "@/app/admin/(protected)/videos/actions";
import VideoForm from "@/components/admin/videos/VideoForm";
import { requireAdmin } from "@/lib/auth";
import {
  getAdminVideo,
  getVideoCategoryOptions,
} from "@/lib/data/admin-videos";
import { videoToFormValues } from "@/lib/validations/video";
import { youtubeThumbnailUrl } from "@/lib/youtube";

export const metadata: Metadata = {
  title: "Edit video (admin)",
  robots: { index: false, follow: false },
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditVideoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  const [video, categories, query] = await Promise.all([
    getAdminVideo(supabase, id),
    getVideoCategoryOptions(supabase),
    searchParams,
  ]);
  if (!video) notFound();

  const justCreated = query.created === "1";
  const thumbnail = youtubeThumbnailUrl(video.youtube_id);

  return (
    <div>
      <Link href="/admin/videos" className="text-sm text-accent hover:underline">
        ← All videos
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
        Edit video
      </h1>
      <p className="mt-2 text-muted">
        {video.title}
        {video.is_published && (
          <>
            {" · "}
            <Link
              href={`/videos/${video.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:underline"
            >
              View on site
            </Link>
          </>
        )}
      </p>

      {justCreated && (
        <p role="status" className="mt-4 rounded-xl border border-green-500/40 bg-green-500/10 p-3 text-sm text-green-500">
          Video created. You can keep editing below.
        </p>
      )}

      {thumbnail && (
        <section
          aria-labelledby="preview-heading"
          className="mt-6 rounded-2xl border border-border bg-surface p-5"
        >
          <h2 id="preview-heading" className="text-sm font-semibold">
            Preview from YouTube
          </h2>
          <p className="mt-1 text-sm text-muted">
            This is the picture YouTube returns for the saved link. If it is the
            wrong video, fix the link below.
          </p>
          <div className="relative mt-4 aspect-video w-full max-w-xs overflow-hidden rounded-xl border border-border bg-surface-2">
            <Image
              src={thumbnail}
              alt={`YouTube thumbnail for ${video.title}`}
              fill
              sizes="320px"
              className="object-cover"
            />
          </div>
        </section>
      )}

      <div className="mt-6">
        <VideoForm
          action={updateVideo.bind(null, video.id)}
          initial={videoToFormValues(video)}
          categories={categories}
          submitLabel="Save changes"
        />
      </div>
    </div>
  );
}