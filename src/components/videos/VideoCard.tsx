import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/lib/format";
import { youtubeThumbnailUrl } from "@/lib/youtube";
import type { VideoSummary } from "@/types/video";

type Props = {
  video: VideoSummary;
  headingLevel?: "h2" | "h3";
};

export default function VideoCard({ video, headingLevel = "h2" }: Props) {
  const Heading = headingLevel;
  const thumbnail = youtubeThumbnailUrl(video.youtube_id);

  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition duration-200 hover:-translate-y-1 hover:border-accent hover:shadow-lg hover:shadow-brand/10">
      <div className="relative aspect-video bg-gradient-to-br from-surface-2 to-brand/20">
        {thumbnail && (
          <Image
            src={thumbnail}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        )}

        {/* Play icon */}
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/65 text-white">
            <svg viewBox="0 0 24 24" className="ml-0.5 h-6 w-6" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </span>

        {video.is_featured && (
          <span className="absolute left-3 top-3 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white">
            Featured
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        {video.category && (
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            {video.category.name}
          </p>
        )}

        <Heading className="mt-1 text-lg font-semibold">
          {/* The ::after makes the whole card clickable */}
          <Link
            href={`/videos/${video.slug}`}
            className="after:absolute after:inset-0"
          >
            {video.title}
          </Link>
        </Heading>

        <p className="mt-2 line-clamp-2 text-sm text-muted">
          {video.description}
        </p>

        <p className="mt-auto pt-4 text-xs text-muted">
          {formatDate(video.published_at)}
        </p>
      </div>
    </article>
  );
}