"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  addProjectResource,
  deleteProjectResource,
  updateProjectResource,
} from "@/app/admin/(protected)/projects/resource-actions";
import type { AdminResource } from "@/lib/data/admin-project-resources";
import { formatFileSize } from "@/lib/file-size";
import { createClient } from "@/lib/supabase/client";
import {
  ALLOWED_RESOURCE_EXTENSIONS,
  MAX_RESOURCE_TITLE_LENGTH,
  MAX_RESOURCES_PER_PROJECT,
  RESOURCE_KINDS,
  resourceStoragePath,
  validateResourceFile,
  type ResourceKind,
} from "@/lib/validations/resource";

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

function KindSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: ResourceKind;
  onChange: (value: ResourceKind) => void;
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value as ResourceKind)}
      className={inputClass}
    >
      {Object.entries(RESOURCE_KINDS).map(([key, label]) => (
        <option key={key} value={key}>
          {label}
        </option>
      ))}
    </select>
  );
}

function ResourceItem({ resource }: { resource: AdminResource }) {
  const router = useRouter();
  const [title, setTitle] = useState(resource.title);
  const [kind, setKind] = useState<ResourceKind>(resource.kind);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  const size = formatFileSize(resource.file_size_bytes);
  const details = [
    resource.file_name,
    size,
    `${resource.download_count} ${
      resource.download_count === 1 ? "download" : "downloads"
    }`,
  ]
    .filter(Boolean)
    .join(" · ");

  async function handleSave() {
    setBusy("save");
    setMessage(null);
    const result = await updateProjectResource(resource.id, title, kind);
    setBusy(null);
    setMessage(
      result.ok
        ? { type: "success", text: "Saved." }
        : { type: "error", text: result.error }
    );
  }

  async function handleDelete() {
    if (!window.confirm("Delete this file? Visitors will no longer be able to download it.")) {
      return;
    }
    setBusy("delete");
    setMessage(null);
    const result = await deleteProjectResource(resource.id);
    setBusy(null);
    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }
    router.refresh();
  }

  const disabled = busy !== null;

  return (
    <li className="rounded-xl border border-border bg-background p-4">
      <p className="break-words text-xs text-muted">{details}</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_12rem]">
        <div>
          <label htmlFor={`title-${resource.id}`} className="text-sm font-medium">
            Title
          </label>
          <input
            id={`title-${resource.id}`}
            type="text"
            value={title}
            maxLength={MAX_RESOURCE_TITLE_LENGTH}
            onChange={(event) => setTitle(event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`kind-${resource.id}`} className="text-sm font-medium">
            Kind
          </label>
          <KindSelect id={`kind-${resource.id}`} value={kind} onChange={setKind} />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={disabled}
          className="rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {busy === "save" ? "Saving…" : "Save"}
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
    </li>
  );
}

export default function ResourcesManager({
  projectId,
  resources,
}: {
  projectId: string;
  resources: AdminResource[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<ResourceKind>("dataset");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  async function handleUpload() {
    const file = inputRef.current?.files?.[0];
    if (!file) {
      setMessage({ type: "error", text: "Choose a file first." });
      return;
    }
    if (resources.length >= MAX_RESOURCES_PER_PROJECT) {
      setMessage({
        type: "error",
        text: `A project can have at most ${MAX_RESOURCES_PER_PROJECT} files.`,
      });
      return;
    }

    const problem = validateResourceFile(file);
    if (problem) {
      setMessage({ type: "error", text: problem });
      return;
    }

    // If no title is typed, use the file name without its extension.
    const finalTitle = title.trim() || file.name.replace(/\.[^.]+$/, "");

    setUploading(true);
    setMessage(null);

    const path = resourceStoragePath(projectId, file.name);
    const supabase = createClient();
    const { error } = await supabase.storage
      .from("resources")
      .upload(path, file, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });

    if (error) {
      console.error("File upload error:", error.message);
      setUploading(false);
      setMessage({ type: "error", text: "Upload failed. Please try again." });
      return;
    }

    const result = await addProjectResource(projectId, path, finalTitle, kind, file.name);
    setUploading(false);

    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }

    if (inputRef.current) inputRef.current.value = "";
    setTitle("");
    setMessage({ type: "success", text: "File added." });
    router.refresh();
  }

  return (
    <div className="mt-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
        <div>
          <label htmlFor="resource-title" className="text-sm font-medium">
            Title
          </label>
          <input
            id="resource-title"
            type="text"
            value={title}
            maxLength={MAX_RESOURCE_TITLE_LENGTH}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Leave empty to use the file name"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="resource-kind" className="text-sm font-medium">
            Kind
          </label>
          <KindSelect id="resource-kind" value={kind} onChange={setKind} />
        </div>
      </div>

      <div className="mt-3">
        <label htmlFor="resource-file" className="text-sm font-medium">
          File
        </label>
        <input
          id="resource-file"
          ref={inputRef}
          type="file"
          accept={ALLOWED_RESOURCE_EXTENSIONS.map((extension) => `.${extension}`).join(",")}
          className="mt-1 block w-full text-sm text-muted file:mr-3 file:rounded-full file:border file:border-border file:bg-background file:px-4 file:py-2 file:text-sm file:font-semibold file:text-foreground"
        />
        <p className="mt-1 text-xs text-muted">
          Allowed: {ALLOWED_RESOURCE_EXTENSIONS.join(", ")}. Up to 25 MB.{" "}
          {resources.length} of {MAX_RESOURCES_PER_PROJECT} used.
        </p>
      </div>

      <button
        type="button"
        onClick={handleUpload}
        disabled={uploading}
        className="mt-3 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
      >
        {uploading ? "Uploading…" : "Upload"}
      </button>
      <StatusLine message={message} />

      {resources.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No files yet.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {resources.map((resource) => (
            <ResourceItem key={resource.id} resource={resource} />
          ))}
        </ul>
      )}
    </div>
  );
}