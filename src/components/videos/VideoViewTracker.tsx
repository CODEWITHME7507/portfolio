"use client";

import { useEffect } from "react";

export default function VideoViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `viewed:video:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage may be blocked; the view is simply counted each time.
    }

    fetch("/api/track/video-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
      keepalive: true,
    }).catch(() => {
      // Tracking must never break the page.
    });
  }, [slug]);

  return null;
}