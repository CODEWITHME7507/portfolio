"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createNote, updateNote } from "@/app/admin/(protected)/notes/actions";
import { createClient } from "@/lib/supabase/client";
import {
  cleanNoteFields,
  MAX_NOTE_DESCRIPTION_LENGTH,
  MAX_NOTE_SUBJECT_LENGTH,
  MAX_NOTE_TITLE_LENGTH,
  NOTE_FILE_EXTENSIONS,
  noteStoragePath,
  validateNoteFile,
  type NoteFieldErrors,
  type NoteFields,
} from "@/lib/validations/note";

type Props = {
  mode: "create" | "edit";
  noteId?: string;
  initial: NoteFields;
  categories: { id: string; name: string }[];
  currentFile?: {
    name: string;
    typeLabel: string;
    size: string | null;
    downloads: number;
  };
};

const inputClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-sm text-red-500">
      {message}
    </p>
  );
}

export default function NoteForm({
  mode,
  noteId,
  initial,
  categories,
  currentFile,
}: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [subject, setSubject] = useState(initial.subject);
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [isPublished, setIsPublished] = useState(initial.isPublished);

  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<NoteFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    setFormError(null);

    const fields: NoteFields = { title, description, subject, categoryId, isPublished };
    const file = fileRef.current?.files?.[0] ?? null;

    // Check everything here first, so nothing is uploaded needlessly.
    const nextErrors: NoteFieldErrors = {};
    const cleaned = cleanNoteFields(fields);
    if (!cleaned.ok) Object.assign(nextErrors, cleaned.fieldErrors);

    if (mode === "create" && !file) {
      nextErrors.file = "Choose a file to upload.";
    } else if (file) {
      const problem = validateNoteFile(file);
      if (problem) nextErrors.file = problem;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    // A new note gets its ID here, so its file can be stored in its own folder.
    const id = mode === "edit" && noteId ? noteId : crypto.randomUUID();
    let upload: { path: string; fileName: string } | null = null;

    if (file) {
      setBusy("Uploading file…");
      const path = noteStoragePath(id, file.name);
      const supabase = createClient();
      const { error } = await supabase.storage
        .from("resources")
        .upload(path, file, {
          contentType: file.type || "application/octet-stream",
          upsert: false,
        });

      if (error) {
        console.error("Note file upload error:", error.message);
        setBusy(null);
        setFormError("The file upload failed. Please try again.");
        return;
      }
      upload = { path, fileName: file.name };
    }

    setBusy("Saving…");
    const result =
      mode === "create"
        ? await createNote({ id, ...fields, upload })
        : await updateNote({ id, ...fields, upload });
    setBusy(null);

    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      setFormError(result.error ?? null);
      return;
    }

    if (mode === "create") {
      router.push(`/admin/notes/${result.id}?created=1`);
      return;
    }

    if (fileRef.current) fileRef.current.value = "";
    setSaved(true);
    router.refresh();
  }

  const pending = busy !== null;

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {formError && (
        <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-500">
          {formError}
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-xl border border-green-500/40 bg-green-500/10 p-3 text-sm text-green-500">
          Saved.
        </p>
      )}
      {Object.keys(errors).length > 0 && (
        <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-500">
          Please fix the highlighted fields below.
        </p>
      )}

      <fieldset className="space-y-5 rounded-2xl border border-border bg-surface p-5">
        <legend className="px-2 text-sm font-semibold">Note</legend>

        <div>
          <label htmlFor="title" className="text-sm font-medium">
            Title
          </label>
          <input
            id="title"
            type="text"
            value={title}
            maxLength={MAX_NOTE_TITLE_LENGTH}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? "title-error" : undefined}
            className={inputClass}
          />
          <FieldError id="title-error" message={errors.title} />
        </div>

        <div>
          <label htmlFor="description" className="text-sm font-medium">
            Description
          </label>
          <textarea
            id="description"
            rows={4}
            value={description}
            maxLength={MAX_NOTE_DESCRIPTION_LENGTH}
            onChange={(event) => setDescription(event.target.value)}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? "description-error" : undefined}
            className={inputClass}
          />
          <FieldError id="description-error" message={errors.description} />
        </div>

        <div>
          <label htmlFor="subject" className="text-sm font-medium">
            Subject
          </label>
          <input
            id="subject"
            type="text"
            value={subject}
            maxLength={MAX_NOTE_SUBJECT_LENGTH}
            onChange={(event) => setSubject(event.target.value)}
            aria-invalid={errors.subject ? true : undefined}
            aria-describedby="subject-hint"
            className={inputClass}
          />
          <p id="subject-hint" className="mt-1 text-xs text-muted">
            A short topic such as SQL, Excel or Statistics. Optional.
          </p>
          <FieldError id="subject-error" message={errors.subject} />
        </div>

        <div>
          <label htmlFor="category" className="text-sm font-medium">
            Category
          </label>
          <select
            id="category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            aria-invalid={errors.categoryId ? true : undefined}
            className={inputClass}
          >
            <option value="">No category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <FieldError id="category-error" message={errors.categoryId} />
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <legend className="px-2 text-sm font-semibold">File</legend>

        {mode === "edit" && currentFile && (
          <div className="rounded-xl border border-border bg-background p-4 text-sm">
            <p className="font-medium">Current file</p>
            <p className="mt-1 break-all text-muted">
              {[
                currentFile.name,
                currentFile.typeLabel,
                currentFile.size,
                `${currentFile.downloads} ${
                  currentFile.downloads === 1 ? "download" : "downloads"
                }`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        )}

        <div>
          <label htmlFor="file" className="text-sm font-medium">
            {mode === "edit" ? "Replace file (optional)" : "File"}
          </label>
          <input
            id="file"
            ref={fileRef}
            type="file"
            accept={NOTE_FILE_EXTENSIONS.map((extension) => `.${extension}`).join(",")}
            aria-invalid={errors.file ? true : undefined}
            aria-describedby="file-hint"
            className="mt-1 block w-full text-sm text-muted file:mr-3 file:rounded-full file:border file:border-border file:bg-background file:px-4 file:py-2 file:text-sm file:font-semibold file:text-foreground"
          />
          <p id="file-hint" className="mt-1 text-xs text-muted">
            Allowed: {NOTE_FILE_EXTENSIONS.join(", ")}. Up to 25 MB.
            {mode === "edit" && " The old file is deleted when the new one is saved."}
          </p>
          <FieldError id="file-error" message={errors.file} />
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <legend className="px-2 text-sm font-semibold">Visibility</legend>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(event) => setIsPublished(event.target.checked)}
            className="mt-0.5 h-4 w-4"
          />
          <span>
            <span className="font-medium">Published</span>
            <span className="block text-muted">
              Visitors can see and download it. Leave unticked to keep it as a draft.
            </span>
          </span>
        </label>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {pending ? busy : mode === "create" ? "Create note" : "Save changes"}
        </button>
        <Link
          href="/admin/notes"
          className="rounded-full border border-border px-5 py-2.5 text-sm text-muted transition hover:text-foreground"
        >
          Back to notes
        </Link>
      </div>
    </form>
  );
}