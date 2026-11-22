// Returns a normal web link (https or http) or null. Anything else, such as a
// "javascript:" link, is rejected so it can never be used as a clickable link.
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}