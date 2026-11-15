"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  addProjectScreenshot,
  deleteProjectScreenshot,
  moveProjectScreenshot,
  updateProjectScreenshot,
} from "@/app/admin/(protected)/projects/screenshot-actions";
import type { AdminScreenshot } from "@/lib/data/admin-project-media";
import { prepareImageForUpload } from "@/lib/image-resize";
import { publicMediaUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";
import { IMAGE_EXTENSIONS, validateImageFile } from "@/lib/validations/media";
import {
  MAX_ALT_LENGTH,
  MAX_CAPTION_LENGTH,
  MAX_SCREENSHOTS_PER_PROJECT,
  screenshotStoragePath,
} from "@/lib/validations/screenshot";

const SCREENSHOT_MAX_SIDE = 1600;
const MAX_ORIGINAL_BYTES = 15 * 1024 * 1024; // large originals are fine; they get shrunk

type Message = { type: "error" | "success"; text: string };

const inputClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm";

function StatusLine({ message }: { message: Message | null }) {
  if (!message) return null;
  return (
    <p
      role={message.type === "error" ? "alert" : "status"}
      className={`mt-2 text-sm ${
        message.type === "error" ? "text-red-500" : "text-green-500"
      }`}
    >
      {message.text}
    </p>
  );
}

function ScreenshotItem({
  image,
  position,
  total,
}: {
  image: AdminScreenshot;
  position: number;
  total: number;
}) {
  const router = useRouter();
  const [alt, setAlt] = useState(image.alt_text ?? "");
  const [caption, setCaption] = useState(image.caption ?? "");
  const [busy, setBusy] = useState<"save" | "move" | "delete" | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  const url = publicMediaUrl(image.storage_path);

  async function handleSave() {
    setBusy("save");
    setMessage(null);
    const result = await updateProjectScreenshot(image.id, alt, caption);
    setBusy(null);
    setMessage(
      result.ok
        ? { type: "success", text: "Saved." }
        : { type: "error", text: result.error }
    );
  }

  async function handleMove(direction: "up" | "down") {
    setBusy("move");
    setMessage(null);
    const result = await moveProjectScreenshot(image.id, direction);
    setBusy(null);
    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }
    router.refresh();
  }

  async function handleDelete() {
    if (!window.confirm("Delete this screenshot? This cannot be undone.")) return;
    setBusy("delete");
    setMessage(null);
    const result = await deleteProjectScreenshot(image.id);
    setBusy(null);
    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }
    router.refresh();
  }

  const disabled = busy !== null;

  return (
    <li className="grid gap-4 rounded-xl border border-border bg-background p-4 sm:grid-cols-[10rem_1fr]">
      <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-surface-2 sm:w-40">
        {url && (
          <Image
            src={url}
            alt={alt || `Screenshot ${position}`}
            fill
            unoptimized
            sizes="160px"
            className="object-cover"
          />
        )}
      </div>

      <div>
        <p className="text-xs font-semibold text-muted">
          Screenshot {position} of {total}
        </p>

        <label htmlFor={`alt-${image.id}`} className="mt-2 block text-sm font-medium">
          Description
        </label>
        <input
          id={`alt-${image.id}`}
          type="text"
          value={alt}
          maxLength={MAX_ALT_LENGTH}
          onChange={(event) => setAlt(event.target.value)}
          aria-describedby={`alt-hint-${image.id}`}
          className={inputClass}
        />
        <p id={`alt-hint-${image.id}`} className="mt-1 text-xs text-muted">
          Describe the picture in a few words. Screen readers read this aloud.
        </p>

        <label htmlFor={`caption-${image.id}`} className="mt-3 block text-sm font-medium">
          Caption (optional)
        </label>
        <input
          id={`caption-${image.id}`}
          type="text"
          value={caption}
          maxLength={MAX_CAPTION_LENGTH}
          onChange={(event) => setCaption(event.target.value)}
          className={inputClass}
        />

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={disabled}
            className="rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            {busy === "save" ? "Saving…" : "Save text"}
          </button>
          <button
            type="button"
            onClick={() => handleMove("up")}
            disabled={disabled || position === 1}
            aria-label={`Move screenshot ${position} up`}
            className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold transition hover:border-accent hover:text-accent disabled:opacity-40"
          >
            Move up
          </button>
          <button
            type="button"
            onClick={() => handleMove("down")}
            disabled={disabled || position === total}
            aria-label={`Move screenshot ${position} down`}
            className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold transition hover:border-accent hover:text-accent disabled:opacity-40"
          >
            Move down
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={disabled}
            className="rounded-full border border-red-500/50 px-4 py-1.5 text-xs font-semibold text-red-500 transition hover:bg-red-500/10 disabled:opacity-60"
          >
            {busy === "delete" ? "Deleting…" : "Delete"}
          </button>
        </div>

        <StatusLine message={message} />
      </div>
    </li>
  );
}

export default function ScreenshotsManager({
  projectId,
  images,
}: {
  projectId: string;
  images: AdminScreenshot[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  const uploading = progress !== null;
  const remaining = MAX_SCREENSHOTS_PER_PROJECT - images.length;

  async function handleUpload() {
    const files = Array.from(inputRef.current?.files ?? []);

    if (files.length === 0) {
      setMessage({ type: "error", text: "Choose one or more images first." });
      return;
    }
    if (files.length > remaining) {
      setMessage({
        type: "error",
        text:
          remaining > 0
            ? `You can add ${remaining} more screenshot${remaining === 1 ? "" : "s"}.`
            : `This project already has the maximum of ${MAX_SCREENSHOTS_PER_PROJECT} screenshots.`,
      });
      return;
    }

    setMessage(null);
    const supabase = createClient();
    let added = 0;
    let failure: string | null = null;

    for (const [index, chosen] of files.entries()) {
      setProgress(`Uploading ${index + 1} of ${files.length}…`);

      if (!Object.hasOwn(IMAGE_EXTENSIONS, chosen.type)) {
        failure = `${chosen.name}: use a JPG, PNG or WebP image.`;
        break;
      }
      if (chosen.size > MAX_ORIGINAL_BYTES) {
        failure = `${chosen.name}: the file is larger than 15 MB.`;
        break;
      }

      // Large images are shrunk first so the website stays fast.
      const file = await prepareImageForUpload(chosen, SCREENSHOT_MAX_SIDE);
      const problem = validateImageFile(file);
      if (problem) {
        failure = `${chosen.name}: ${problem}`;
        break;
      }

      const path = screenshotStoragePath(projectId, IMAGE_EXTENSIONS[file.type]);
      const { error } = await supabase.storage
        .from("public-media")
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
          cacheControl: "31536000",
        });

      if (error) {
        console.error("Screenshot upload error:", error.message);
        failure = `${chosen.name}: the upload failed. Please try again.`;
        break;
      }

      const result = await addProjectScreenshot(projectId, path);
      if (!result.ok) {
        failure = `${chosen.name}: ${result.error}`;
        break;
      }
      added += 1;
    }

    setProgress(null);
    if (inputRef.current) inputRef.current.value = "";

    if (failure) {
      setMessage({
        type: "error",
        text:
          added > 0
            ? `${added} added. Then it stopped. ${failure}`
            : failure,
      });
    } else {
      setMessage({
        type: "success",
        text: `${added} screenshot${added === 1 ? "" : "s"} added. Add a description to each one below.`,
      });
    }

    if (added > 0) router.refresh();
  }

  return (
    <div className="mt-4">
      <div>
        <label htmlFor="screenshot-files" className="text-sm font-medium">
          Add screenshots
        </label>
        <input
          id="screenshot-files"
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="mt-1 block w-full text-sm text-muted file:mr-3 file:rounded-full file:border file:border-border file:bg-background file:px-4 file:py-2 file:text-sm file:font-semibold file:text-foreground"
        />
        <p className="mt-1 text-xs text-muted">
          JPG, PNG or WebP. You can choose several at once (hold Ctrl). Large
          images are shrunk automatically. {images.length} of{" "}
          {MAX_SCREENSHOTS_PER_PROJECT} used.
        </p>

        <button
          type="button"
          onClick={handleUpload}
          disabled={uploading}
          className="mt-3 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {uploading ? progress : "Upload"}
        </button>
        <StatusLine message={message} />
      </div>

      {images.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No screenshots yet.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {images.map((image, index) => (
            <ScreenshotItem
              key={image.id}
              image={image}
              position={index + 1}
              total={images.length}
            />
          ))}
        </ul>
      )}
    </div>
  );
}