import Link from "next/link";
import { notFound } from "next/navigation";
import { getRelatedVideos, getVideoBySlug } from "@/lib/data/videos";
import { formatDate } from "@/lib/format";
import { youtubeEmbedUrl, youtubeWatchUrl } from "@/lib/youtube";
import VideoCard from "./VideoCard";
import VideoViewTracker from "./VideoViewTracker";

export default async function VideoDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const video = await getVideoBySlug(slug);
  if (!video) notFound();

  const embedUrl = youtubeEmbedUrl(video.youtube_id);
  const watchUrl = youtubeWatchUrl(video.youtube_id);
  if (!embedUrl || !watchUrl) notFound();

  const related = await getRelatedVideos(video);

  return (
    <article>
      <VideoViewTracker slug={video.slug} />

      <Link href="/videos" className="text-sm text-accent hover:underline">
        ← All videos
      </Link>

      <div className="relative mt-6 aspect-video overflow-hidden rounded-2xl border border-border bg-black">
        <iframe
          src={embedUrl}
          title={video.title}
          loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      </div>

      {video.category && (
        <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-accent">
          {video.category.name}
        </p>
      )}
      <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
        {video.title}
      </h1>
      <p className="mt-3 text-sm text-muted">
        {formatDate(video.published_at)} · {video.view_count}{" "}
        {video.view_count === 1 ? "view" : "views"}
      </p>

      {video.description && (
        <p className="mt-6 whitespace-pre-line leading-relaxed text-muted">
          {video.description}
        </p>
      )}

      <a
        href={watchUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold transition hover:border-accent hover:text-accent"
      >
        Watch on YouTube
      </a>

      {related.length > 0 && (
        <section className="mt-14" aria-labelledby="related-heading">
          <h2 id="related-heading" className="text-xl font-semibold">
            Related videos
          </h2>
          <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <li key={item.id} className="flex">
                <div className="flex-1">
                  <VideoCard video={item} headingLevel="h3" />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}