import { isValidYoutubeId } from "@/lib/youtube";

export type ParsedYoutube = { id: string; canonicalUrl: string };

const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

const PATH_PREFIXES_WITH_ID = new Set(["embed", "shorts", "live", "v"]);

function build(id: string): ParsedYoutube {
  return { id, canonicalUrl: `https://www.youtube.com/watch?v=${id}` };
}

// Accepts the usual YouTube link formats (watch, youtu.be, shorts, embed, live)
// or a bare 11-character video ID. Anything else is rejected.
export function parseYoutubeInput(input: string): ParsedYoutube | null {
  const value = input.trim();
  if (!value || value.length > 300) return null;

  if (isValidYoutubeId(value)) return build(value);

  let url: URL;
  try {
    url = new URL(value.includes("://") ? value : `https://${value}`);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const host = url.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) return null;

  const parts = url.pathname.split("/").filter(Boolean);
  let candidate: string | null = null;

  if (host === "youtu.be" || host === "www.youtu.be") {
    candidate = parts[0] ?? null;
  } else if (parts[0] === "watch") {
    candidate = url.searchParams.get("v");
  } else if (parts[0] && PATH_PREFIXES_WITH_ID.has(parts[0])) {
    candidate = parts[1] ?? null;
  }

  return candidate && isValidYoutubeId(candidate) ? build(candidate) : null;
}