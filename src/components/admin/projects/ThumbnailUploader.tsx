"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  removeProjectThumbnail,
  setProjectThumbnail,
} from "@/app/admin/(protected)/projects/media-actions";
import { prepareImageForUpload } from "@/lib/image-resize";
import { publicMediaUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";
import {
  IMAGE_EXTENSIONS,
  thumbnailStoragePath,
  validateImageFile,
} from "@/lib/validations/media";

type Props = {
  projectId: string;
  thumbnailPath: string | null;
};

type Message = { type: "error" | "success"; text: string };

const THUMBNAIL_MAX_SIDE = 1200;

export default function ThumbnailUploader({ projectId, thumbnailPath }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  const currentUrl = publicMediaUrl(thumbnailPath);

  async function handleUpload() {
    const chosen = inputRef.current?.files?.[0];
    if (!chosen) {
      setMessage({ type: "error", text: "Choose an image first." });
      return;
    }

    const firstProblem = validateImageFile(chosen);
    if (firstProblem) {
      setMessage({ type: "error", text: firstProblem });
      return;
    }

    setBusy("upload");
    setMessage(null);

    // Large images are shrunk first so the website stays fast.
    const file = await prepareImageForUpload(chosen, THUMBNAIL_MAX_SIDE);
    const secondProblem = validateImageFile(file);
    if (secondProblem) {
      setBusy(null);
      setMessage({ type: "error", text: secondProblem });
      return;
    }

    const path = thumbnailStoragePath(projectId, IMAGE_EXTENSIONS[file.type]);
    const supabase = createClient();
    const { error } = await supabase.storage
      .from("public-media")
      .upload(path, file, {
        contentType: file.type,
        upsert: false,
        cacheControl: "31536000",
      });

    if (error) {
      console.error("Thumbnail upload error:", error.message);
      setBusy(null);
      setMessage({
        type: "error",
        text: "Upload failed. Check the file and try again.",
      });
      return;
    }

    const result = await setProjectThumbnail(projectId, path);
    setBusy(null);

    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }

    if (inputRef.current) inputRef.current.value = "";
    setMessage({ type: "success", text: "Thumbnail saved." });
    router.refresh();
  }

  async function handleRemove() {
    if (!window.confirm("Remove this thumbnail?")) return;

    setBusy("remove");
    setMessage(null);
    const result = await removeProjectThumbnail(projectId);
    setBusy(null);

    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }

    setMessage({ type: "success", text: "Thumbnail removed." });
    router.refresh();
  }

  return (
    <div className="mt-4 grid gap-5 sm:grid-cols-[16rem_1fr]">
      <div className="relative aspect-video w-full max-w-xs overflow-hidden rounded-xl border border-border bg-surface-2">
        {currentUrl ? (
          <Image
            src={currentUrl}
            alt="Current project thumbnail"
            fill
            unoptimized
            sizes="320px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">
            No thumbnail yet
          </div>
        )}
      </div>

      <div>
        <label htmlFor="thumbnail-file" className="text-sm font-medium">
          {currentUrl ? "Replace thumbnail" : "Upload thumbnail"}
        </label>
        <input
          id="thumbnail-file"
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="mt-1 block w-full text-sm text-muted file:mr-3 file:rounded-full file:border file:border-border file:bg-background file:px-4 file:py-2 file:text-sm file:font-semibold file:text-foreground"
        />
        <p className="mt-1 text-xs text-muted">
          JPG, PNG or WebP, up to 5 MB. Large images are shrunk automatically. A
          wide image (16:9) looks best.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleUpload}
            disabled={busy !== null}
            className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            {busy === "upload" ? "Uploading…" : "Upload"}
          </button>
          {currentUrl && (
            <button
              type="button"
              onClick={handleRemove}
              disabled={busy !== null}
              className="rounded-full border border-red-500/50 px-5 py-2 text-sm font-semibold text-red-500 transition hover:bg-red-500/10 disabled:opacity-60"
            >
              {busy === "remove" ? "Removing…" : "Remove"}
            </button>
          )}
        </div>

        {message && (
          <p
            role={message.type === "error" ? "alert" : "status"}
            className={`mt-3 text-sm ${
              message.type === "error" ? "text-red-500" : "text-green-500"
            }`}
          >
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}