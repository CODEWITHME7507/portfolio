import { fileExtension, safeStorageName } from "@/lib/validations/resource";

// Shared by the note form (browser) and the save actions (server).

export const NOTE_FILE_EXTENSIONS = [
  "pdf",
  "docx",
  "xlsx",
  "csv",
  "sql",
  "ipynb",
] as const;

export type NoteFileExtension = (typeof NOTE_FILE_EXTENSIONS)[number];

export const MAX_NOTE_BYTES = 25 * 1024 * 1024; // matches the resources bucket limit
export const MAX_NOTE_TITLE_LENGTH = 150;
export const MAX_NOTE_DESCRIPTION_LENGTH = 2000;
export const MAX_NOTE_SUBJECT_LENGTH = 60;

const ALLOWED: readonly string[] = NOTE_FILE_EXTENSIONS;

const UUID_PART =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const UUID_OR_EMPTY = new RegExp(`^$|^${UUID_PART}$`, "i");

export type NoteFields = {
  title: string;
  description: string;
  subject: string;
  categoryId: string;
  isPublished: boolean;
};

export type NoteFieldErrors = Partial<
  Record<"title" | "description" | "subject" | "categoryId" | "file", string>
>;

export type NoteSaveInput = NoteFields & {
  id: string;
  upload: { path: string; fileName: string } | null;
};

export type NoteSaveResult =
  | { ok: true; id: string }
  | { ok: false; error?: string; fieldErrors?: NoteFieldErrors };

export const EMPTY_NOTE_FIELDS: NoteFields = {
  title: "",
  description: "",
  subject: "",
  categoryId: "",
  isPublished: false,
};

// The file type always comes from the file's extension, never from the form.
export function noteFileType(fileName: string): NoteFileExtension | null {
  const extension = fileExtension(fileName);
  return ALLOWED.includes(extension) ? (extension as NoteFileExtension) : null;
}

// Returns a message if the file is not acceptable, or null if it is fine.
export function validateNoteFile(file: { name: string; size: number }): string | null {
  if (!noteFileType(file.name)) {
    return `Allowed file types: ${NOTE_FILE_EXTENSIONS.join(", ")}.`;
  }
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_NOTE_BYTES) return "The file must be 25 MB or smaller.";
  return null;
}

export type CleanedNoteFields =
  | {
      ok: true;
      data: {
        title: string;
        description: string;
        subject: string | null;
        category_id: string | null;
        is_published: boolean;
      };
    }
  | { ok: false; fieldErrors: NoteFieldErrors };

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function cleanNoteFields(input: NoteFields): CleanedNoteFields {
  const title = asText(input?.title).trim();
  const description = asText(input?.description).trim();
  const subject = asText(input?.subject).trim();
  const categoryId = asText(input?.categoryId).trim();

  const fieldErrors: NoteFieldErrors = {};

  if (!title) fieldErrors.title = "Enter a title.";
  else if (title.length > MAX_NOTE_TITLE_LENGTH) {
    fieldErrors.title = `Keep the title under ${MAX_NOTE_TITLE_LENGTH} characters.`;
  }
  if (description.length > MAX_NOTE_DESCRIPTION_LENGTH) {
    fieldErrors.description = `Keep the description under ${MAX_NOTE_DESCRIPTION_LENGTH} characters.`;
  }
  if (subject.length > MAX_NOTE_SUBJECT_LENGTH) {
    fieldErrors.subject = `Keep the subject under ${MAX_NOTE_SUBJECT_LENGTH} characters.`;
  }
  if (!UUID_OR_EMPTY.test(categoryId)) {
    fieldErrors.categoryId = "Choose a valid category.";
  }

  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };

  return {
    ok: true,
    data: {
      title,
      description,
      subject: subject === "" ? null : subject,
      category_id: categoryId === "" ? null : categoryId,
      is_published: input?.isPublished === true,
    },
  };
}

// Runs in the browser only (uses crypto.randomUUID).
export function noteStoragePath(noteId: string, fileName: string): string {
  return `notes/${noteId}/${crypto.randomUUID()}-${safeStorageName(fileName)}`;
}

// The server accepts only paths in exactly this shape for this note.
export function isValidNotePath(noteId: string, path: string): boolean {
  const prefix = `notes/${noteId}/`;
  if (!path.startsWith(prefix)) return false;
  const rest = path.slice(prefix.length);
  const extensions = NOTE_FILE_EXTENSIONS.join("|");
  return new RegExp(
    `^${UUID_PART}-[a-z0-9][a-z0-9-]{0,59}\\.(${extensions})$`
  ).test(rest);
}

// The name a visitor's browser saves the file as. Never contains folders.
export function cleanNoteDownloadName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const lastPart = raw.split(/[\\/]/).pop() ?? "";
  const cleaned = lastPart
    .replace(/[\u0000-\u001f\u007f"<>|*?:]/g, "")
    .trim()
    .slice(-150);
  if (!cleaned) return null;
  return noteFileType(cleaned) ? cleaned : null;
}