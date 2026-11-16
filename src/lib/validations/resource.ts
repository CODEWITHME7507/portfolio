// Shared by the files manager (browser) and the save actions (server).

export const RESOURCE_KINDS = {
  documentation: "Documentation",
  dataset: "Dataset",
  other: "Other file",
} as const;

export type ResourceKind = keyof typeof RESOURCE_KINDS;

export const ALLOWED_RESOURCE_EXTENSIONS = [
  "pdf",
  "docx",
  "xlsx",
  "pptx",
  "csv",
  "sql",
  "ipynb",
  "txt",
  "md",
  "json",
  "zip",
] as const;

export const MAX_RESOURCE_BYTES = 25 * 1024 * 1024; // matches the resources bucket limit
export const MAX_RESOURCES_PER_PROJECT = 20;
export const MAX_RESOURCE_TITLE_LENGTH = 150;

const UUID_PART =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

const ALLOWED: readonly string[] = ALLOWED_RESOURCE_EXTENSIONS;

export function fileExtension(fileName: string): string {
  const index = fileName.lastIndexOf(".");
  return index < 0 ? "" : fileName.slice(index + 1).toLowerCase();
}

// Returns a message if the file is not acceptable, or null if it is fine.
export function validateResourceFile(file: { name: string; size: number }): string | null {
  if (!ALLOWED.includes(fileExtension(file.name))) {
    return `Allowed file types: ${ALLOWED_RESOURCE_EXTENSIONS.join(", ")}.`;
  }
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_RESOURCE_BYTES) return "The file must be 25 MB or smaller.";
  return null;
}

// A plain, safe name for the storage path, e.g. "My Data (v2).CSV" -> "my-data-v2.csv".
export function safeStorageName(fileName: string): string {
  const extension = fileExtension(fileName);
  const withoutExtension = fileName.slice(
    0,
    fileName.length - (extension ? extension.length + 1 : 0)
  );
  const base = withoutExtension
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return `${base || "file"}.${extension}`;
}

// Runs in the browser only (uses crypto.randomUUID).
export function resourceStoragePath(projectId: string, fileName: string): string {
  return `projects/${projectId}/resources/${crypto.randomUUID()}-${safeStorageName(fileName)}`;
}

// The server accepts only paths in exactly this shape for this project.
export function isValidResourcePath(projectId: string, path: string): boolean {
  const prefix = `projects/${projectId}/resources/`;
  if (!path.startsWith(prefix)) return false;
  const rest = path.slice(prefix.length);
  const extensions = ALLOWED_RESOURCE_EXTENSIONS.join("|");
  return new RegExp(
    `^${UUID_PART}-[a-z0-9][a-z0-9-]{0,59}\\.(${extensions})$`
  ).test(rest);
}

// The name a visitor's browser saves the file as. Never contains folders.
export function cleanDownloadName(raw: string): string | null {
  const lastPart = raw.split(/[\\/]/).pop() ?? "";
  const cleaned = lastPart
    .replace(/[\u0000-\u001f\u007f"<>|*?:]/g, "")
    .trim()
    .slice(-150);
  if (!cleaned) return null;
  return ALLOWED.includes(fileExtension(cleaned)) ? cleaned : null;
}

export type CleanedMeta =
  | { ok: true; title: string; kind: ResourceKind }
  | { ok: false; error: string };

export function cleanResourceMeta(title: string, kind: string): CleanedMeta {
  const trimmed = title.trim();
  if (!trimmed) return { ok: false, error: "Enter a title for the file." };
  if (trimmed.length > MAX_RESOURCE_TITLE_LENGTH) {
    return {
      ok: false,
      error: `Keep the title under ${MAX_RESOURCE_TITLE_LENGTH} characters.`,
    };
  }
  if (!Object.hasOwn(RESOURCE_KINDS, kind)) {
    return { ok: false, error: "Choose what kind of file this is." };
  }
  return { ok: true, title: trimmed, kind: kind as ResourceKind };
}