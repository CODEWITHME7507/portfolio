// Shared by the screenshot manager (browser) and the save actions (server).

export const MAX_SCREENSHOTS_PER_PROJECT = 20;
export const MAX_ALT_LENGTH = 200;
export const MAX_CAPTION_LENGTH = 300;

const UUID_PART =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

// Runs in the browser only (uses crypto.randomUUID).
export function screenshotStoragePath(projectId: string, extension: string): string {
  return `projects/${projectId}/images/${crypto.randomUUID()}.${extension}`;
}

// The server accepts only paths in exactly this shape for this project.
export function isValidScreenshotPath(projectId: string, path: string): boolean {
  const prefix = `projects/${projectId}/images/`;
  if (!path.startsWith(prefix)) return false;
  const rest = path.slice(prefix.length);
  return new RegExp(`^${UUID_PART}\\.(jpg|png|webp)$`, "i").test(rest);
}

export type CleanedText =
  | { ok: true; alt: string | null; caption: string | null }
  | { ok: false; error: string };

export function cleanScreenshotText(altText: string, caption: string): CleanedText {
  const alt = altText.trim();
  const cap = caption.trim();

  if (alt.length > MAX_ALT_LENGTH) {
    return { ok: false, error: `Keep the description under ${MAX_ALT_LENGTH} characters.` };
  }
  if (cap.length > MAX_CAPTION_LENGTH) {
    return { ok: false, error: `Keep the caption under ${MAX_CAPTION_LENGTH} characters.` };
  }

  return { ok: true, alt: alt === "" ? null : alt, caption: cap === "" ? null : cap };
}