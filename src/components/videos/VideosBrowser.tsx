import Link from "next/link";
import Pagination from "@/components/ui/Pagination";
import {
  getVideoFilters,
  getVideos,
  VIDEO_SORTS,
  VIDEOS_PAGE_SIZE,
  type VideoSort,
} from "@/lib/data/videos";
import VideoCard from "./VideoCard";
import VideoFilters from "./VideoFilters";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function VideosBrowser({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const raw = await searchParams;

  // Clean and limit everything that comes from the URL.
  const q = first(raw.q).trim().slice(0, 100);
  const category = first(raw.category).slice(0, 80);
  const sortParam = first(raw.sort);
  const sort: VideoSort = Object.hasOwn(VIDEO_SORTS, sortParam)
    ? (sortParam as VideoSort)
    : "newest";
  const requestedPage = Number.parseInt(first(raw.page), 10);
  const page =
    Number.isFinite(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, 1000)
      : 1;

  const filters = await getVideoFilters();
  const categoryId = filters.categories.find((c) => c.slug === category)?.id ?? null;

  const { videos, total } = await getVideos({ q, categoryId, sort, page });
  const totalPages = Math.max(1, Math.ceil(total / VIDEOS_PAGE_SIZE));

  const keepParams: Record<string, string> = {};
  if (q) keepParams.q = q;
  if (category) keepParams.category = category;
  if (sort !== "newest") keepParams.sort = sort;

  const firstShown = (page - 1) * VIDEOS_PAGE_SIZE + 1;
  const lastShown = firstShown + videos.length - 1;

  return (
    <>
      <VideoFilters
        categories={filters.categories}
        values={{ q, category, sort }}
      />

      {videos.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="font-medium">No videos found.</p>
          <p className="mt-2 text-sm text-muted">
            Try a different search or remove a filter.
          </p>
          <Link href="/videos" className="mt-4 inline-block text-sm text-accent underline">
            Reset filters
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-6 text-sm text-muted" aria-live="polite">
            Showing {firstShown}–{lastShown} of {total}{" "}
            {total === 1 ? "video" : "videos"}
          </p>
          <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => (
              <li key={video.id} className="flex">
                <div className="flex-1">
                  <VideoCard video={video} />
                </div>
              </li>
            ))}
          </ul>
          <Pagination
            page={page}
            totalPages={totalPages}
            basePath="/videos"
            params={keepParams}
          />
        </>
      )}
    </>
  );
}