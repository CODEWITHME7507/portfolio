const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export function isValidYoutubeId(id: string): boolean {
  return YOUTUBE_ID_PATTERN.test(id);
}

export function youtubeThumbnailUrl(id: string): string | null {
  return isValidYoutubeId(id) ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

// youtube-nocookie.com is YouTube's privacy-enhanced embed domain.
export function youtubeEmbedUrl(id: string): string | null {
  return isValidYoutubeId(id)
    ? `https://www.youtube-nocookie.com/embed/${id}`
    : null;
}

export function youtubeWatchUrl(id: string): string | null {
  return isValidYoutubeId(id) ? `https://www.youtube.com/watch?v=${id}` : null;
}