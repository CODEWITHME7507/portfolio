import type { Metadata } from "next";
import { Suspense } from "react";
import NotesBrowser from "@/components/notes/NotesBrowser";

export const metadata: Metadata = {
  title: "Notes & Learning Resources",
  description:
    "Study notes, practice files and learning resources for Excel, SQL, Python, statistics, Power BI and data analytics.",
};

export default function NotesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        Notes &amp; Learning Resources
      </h1>
      <p className="mt-3 max-w-2xl text-muted">
        Download study notes, datasets and practice files. Search by topic or
        filter by category and file type.
      </p>

      <div className="mt-8">
        <Suspense fallback={<p className="text-muted" aria-busy="true">Loading notes…</p>}>
          <NotesBrowser searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}