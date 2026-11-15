// Shared by the upload form (browser) and the save actions (server).

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // matches the public-media bucket limit

export const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const UUID_PART =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

// Returns a message if the file is not acceptable, or null if it is fine.
export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!Object.hasOwn(IMAGE_EXTENSIONS, file.type)) {
    return "Use a JPG, PNG or WebP image.";
  }
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_IMAGE_BYTES) return "The image must be 5 MB or smaller.";
  return null;
}

// Runs in the browser only (uses crypto.randomUUID).
export function thumbnailStoragePath(projectId: string, extension: string): string {
  return `projects/${projectId}/thumbnail-${crypto.randomUUID()}.${extension}`;
}

// The server accepts only paths in exactly this shape for this project.
export function isValidThumbnailPath(projectId: string, path: string): boolean {
  const prefix = `projects/${projectId}/thumbnail-`;
  if (!path.startsWith(prefix)) return false;
  const rest = path.slice(prefix.length);
  return new RegExp(`^${UUID_PART}\\.(jpg|png|webp)$`, "i").test(rest);
}