import { formatDate } from "@/lib/format";
import { NOTE_FILE_TYPES, type NoteSummary } from "@/types/note";

function formatFileSize(bytes: number | null): string | null {
  if (bytes === null || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const actionClass =
  "inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-semibold transition";

export default function NoteCard({ note }: { note: NoteSummary }) {
  const size = formatFileSize(note.file_size_bytes);
  const typeLabel = NOTE_FILE_TYPES[note.file_type];
  const details = [formatDate(note.created_at), size].filter(Boolean).join(" · ");

  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-surface p-5 transition duration-200 hover:-translate-y-1 hover:border-accent hover:shadow-lg hover:shadow-brand/10">
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-lg bg-brand/15 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-accent">
          {typeLabel}
        </span>
        {note.category && (
          <span className="text-right text-xs text-muted">
            {note.category.name}
          </span>
        )}
      </div>

      <h2 className="mt-4 text-lg font-semibold">{note.title}</h2>

      {note.subject && (
        <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-accent">
          {note.subject}
        </p>
      )}

      <p className="mt-2 line-clamp-3 text-sm text-muted">{note.description}</p>

      <p className="mt-4 text-xs text-muted">
        {details} · {note.download_count}{" "}
        {note.download_count === 1 ? "download" : "downloads"}
      </p>

      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        {/* Plain links (not Next.js Link) so nothing is fetched ahead of time */}
        <a
          href={`/api/notes/${note.id}/download`}
          aria-label={`Download ${note.title}`}
          className={`${actionClass} bg-brand text-white hover:brightness-110`}
        >
          Download
        </a>

        {note.file_type === "pdf" && (
          <a
            href={`/api/notes/${note.id}/preview`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Preview ${note.title} (opens in a new tab)`}
            className={`${actionClass} border border-border hover:border-accent hover:text-accent`}
          >
            Preview
          </a>
        )}
      </div>
    </article>
  );
}