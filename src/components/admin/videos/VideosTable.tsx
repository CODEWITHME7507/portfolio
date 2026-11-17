import Link from "next/link";
import {
  deleteVideo,
  setVideoPublished,
} from "@/app/admin/(protected)/videos/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import type { AdminVideoRow } from "@/lib/data/admin-videos";
import { formatDate } from "@/lib/format";

export default function VideosTable({ videos }: { videos: AdminVideoRow[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full min-w-[56rem] text-left text-sm">
        <thead className="text-xs uppercase tracking-wider text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Video</th>
            <th scope="col" className="px-4 py-3 font-semibold">Category</th>
            <th scope="col" className="px-4 py-3 font-semibold">Status</th>
            <th scope="col" className="px-4 py-3 font-semibold">Featured</th>
            <th scope="col" className="px-4 py-3 font-semibold">Date</th>
            <th scope="col" className="px-4 py-3 font-semibold">Views</th>
            <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {videos.map((video) => (
            <tr key={video.id} className="border-t border-border align-top">
              <td className="px-4 py-3">
                <p className="font-medium">{video.title}</p>
                <p className="text-xs text-muted">/{video.slug}</p>
              </td>
              <td className="px-4 py-3 text-muted">
                {video.category?.name ?? "—"}
              </td>
              <td className="px-4 py-3">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    video.is_published
                      ? "bg-green-500/15 text-green-500"
                      : "bg-surface-2 text-muted"
                  }`}
                >
                  {video.is_published ? "Published" : "Draft"}
                </span>
              </td>
              <td className="px-4 py-3 text-muted">
                {video.is_featured ? "Yes" : "No"}
              </td>
              <td className="px-4 py-3 text-muted">
                {formatDate(video.published_at)}
              </td>
              <td className="px-4 py-3 text-muted">{video.view_count}</td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/videos/${video.id}`}
                    className="rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
                  >
                    Edit
                  </Link>
                  <form
                    action={setVideoPublished.bind(
                      null,
                      video.id,
                      !video.is_published
                    )}
                  >
                    <button
                      type="submit"
                      className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition hover:border-accent hover:text-accent"
                    >
                      {video.is_published ? "Unpublish" : "Publish"}
                    </button>
                  </form>
                  <DeleteButton
                    action={deleteVideo.bind(null, video.id)}
                    confirmMessage={`Delete “${video.title}” permanently? This cannot be undone.`}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}