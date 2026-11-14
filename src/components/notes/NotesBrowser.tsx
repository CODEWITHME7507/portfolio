import Link from "next/link";
import Pagination from "@/components/ui/Pagination";
import {
  getNoteFilters,
  getNotes,
  NOTE_SORTS,
  NOTES_PAGE_SIZE,
  type NoteSort,
} from "@/lib/data/notes";
import { NOTE_FILE_TYPES, type NoteFileType } from "@/types/note";
import NoteCard from "./NoteCard";
import NoteFilters from "./NoteFilters";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function NotesBrowser({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const raw = await searchParams;

  // Clean and limit everything that comes from the URL.
  const q = first(raw.q).trim().slice(0, 100);
  const category = first(raw.category).slice(0, 80);
  const typeParam = first(raw.type);
  const fileType: NoteFileType | null = Object.hasOwn(NOTE_FILE_TYPES, typeParam)
    ? (typeParam as NoteFileType)
    : null;
  const sortParam = first(raw.sort);
  const sort: NoteSort = Object.hasOwn(NOTE_SORTS, sortParam)
    ? (sortParam as NoteSort)
    : "newest";
  const requestedPage = Number.parseInt(first(raw.page), 10);
  const page =
    Number.isFinite(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, 1000)
      : 1;

  const filters = await getNoteFilters();
  const categoryId = filters.categories.find((c) => c.slug === category)?.id ?? null;

  const { notes, total } = await getNotes({ q, categoryId, fileType, sort, page });
  const totalPages = Math.max(1, Math.ceil(total / NOTES_PAGE_SIZE));

  const keepParams: Record<string, string> = {};
  if (q) keepParams.q = q;
  if (category) keepParams.category = category;
  if (fileType) keepParams.type = fileType;
  if (sort !== "newest") keepParams.sort = sort;

  const firstShown = (page - 1) * NOTES_PAGE_SIZE + 1;
  const lastShown = firstShown + notes.length - 1;

  return (
    <>
      <NoteFilters
        categories={filters.categories}
        values={{ q, category, type: fileType ?? "", sort }}
      />

      {notes.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="font-medium">No notes found.</p>
          <p className="mt-2 text-sm text-muted">
            Try a different search or remove a filter.
          </p>
          <Link href="/notes" className="mt-4 inline-block text-sm text-accent underline">
            Reset filters
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-6 text-sm text-muted" aria-live="polite">
            Showing {firstShown}–{lastShown} of {total}{" "}
            {total === 1 ? "note" : "notes"}
          </p>
          <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {notes.map((note) => (
              <li key={note.id}>
                <NoteCard note={note} />
              </li>
            ))}
          </ul>
          <Pagination
            page={page}
            totalPages={totalPages}
            basePath="/notes"
            params={keepParams}
          />
        </>
      )}
    </>
  );
}