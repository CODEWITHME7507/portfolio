import { deleteNote, setNotePublished } from "@/app/admin/(protected)/notes/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import type { AdminNoteRow } from "@/lib/data/admin-notes";
import { formatDate } from "@/lib/format";
import { NOTE_FILE_TYPES } from "@/types/note";

export default function NotesTable({ notes }: { notes: AdminNoteRow[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full min-w-[56rem] text-left text-sm">
        <thead className="text-xs uppercase tracking-wider text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Note</th>
            <th scope="col" className="px-4 py-3 font-semibold">Category</th>
            <th scope="col" className="px-4 py-3 font-semibold">Type</th>
            <th scope="col" className="px-4 py-3 font-semibold">Status</th>
            <th scope="col" className="px-4 py-3 font-semibold">Downloads</th>
            <th scope="col" className="px-4 py-3 font-semibold">Added</th>
            <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {notes.map((note) => (
            <tr key={note.id} className="border-t border-border align-top">
              <td className="px-4 py-3">
                <p className="font-medium">{note.title}</p>
                <p className="break-all text-xs text-muted">{note.file_name}</p>
              </td>
              <td className="px-4 py-3 text-muted">
                {note.category?.name ?? "—"}
              </td>
              <td className="px-4 py-3 text-muted">
                {NOTE_FILE_TYPES[note.file_type]}
              </td>
              <td className="px-4 py-3">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    note.is_published
                      ? "bg-green-500/15 text-green-500"
                      : "bg-surface-2 text-muted"
                  }`}
                >
                  {note.is_published ? "Published" : "Draft"}
                </span>
              </td>
              <td className="px-4 py-3 text-muted">{note.download_count}</td>
              <td className="px-4 py-3 text-muted">
                {formatDate(note.created_at)}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <form
                    action={setNotePublished.bind(
                      null,
                      note.id,
                      !note.is_published
                    )}
                  >
                    <button
                      type="submit"
                      className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition hover:border-accent hover:text-accent"
                    >
                      {note.is_published ? "Unpublish" : "Publish"}
                    </button>
                  </form>
                  <DeleteButton
                    action={deleteNote.bind(null, note.id)}
                    confirmMessage={`Delete “${note.title}” permanently? Its file will be deleted too. This cannot be undone.`}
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