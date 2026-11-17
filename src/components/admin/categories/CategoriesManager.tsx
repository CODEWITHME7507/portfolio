"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  addCategory,
  deleteCategory,
  moveCategory,
  renameCategory,
} from "@/app/admin/(protected)/categories/actions";
import type { AdminCategory } from "@/lib/data/admin-categories";
import {
  CATEGORY_KINDS,
  MAX_CATEGORY_NAME_LENGTH,
  type CategoryKind,
} from "@/lib/validations/category";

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

function CategoryItem({
  kind,
  category,
  position,
  total,
}: {
  kind: CategoryKind;
  category: AdminCategory;
  position: number;
  total: number;
}) {
  const router = useRouter();
  const items = CATEGORY_KINDS[kind].items;
  const [name, setName] = useState(category.name);
  const [busy, setBusy] = useState<"save" | "move" | "delete" | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  async function handleSave() {
    setBusy("save");
    setMessage(null);
    const result = await renameCategory(kind, category.id, name);
    setBusy(null);
    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }
    setMessage({ type: "success", text: "Saved." });
    router.refresh();
  }

  async function handleMove(direction: "up" | "down") {
    setBusy("move");
    setMessage(null);
    const result = await moveCategory(kind, category.id, direction);
    setBusy(null);
    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }
    router.refresh();
  }

  async function handleDelete() {
    const noun = category.item_count === 1 ? items.slice(0, -1) : items;
    const verb = category.item_count === 1 ? "uses" : "use";
    const used =
      category.item_count === 0
        ? `No ${items} use it.`
        : `${category.item_count} ${noun} ${verb} it and will become uncategorized (they are not deleted).`;
    if (!window.confirm(`Delete “${category.name}”? ${used}`)) return;

    setBusy("delete");
    setMessage(null);
    const result = await deleteCategory(kind, category.id);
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
      <label htmlFor={`name-${category.id}`} className="text-sm font-medium">
        Name
      </label>
      <input
        id={`name-${category.id}`}
        type="text"
        value={name}
        maxLength={MAX_CATEGORY_NAME_LENGTH}
        onChange={(event) => setName(event.target.value)}
        className={inputClass}
      />
      <p className="mt-1 text-xs text-muted">
        {category.item_count} {category.item_count === 1 ? items.slice(0, -1) : items} · address “{category.slug}”
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={disabled}
          className="rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {busy === "save" ? "Saving…" : "Save name"}
        </button>
        <button
          type="button"
          onClick={() => handleMove("up")}
          disabled={disabled || position === 1}
          aria-label={`Move ${category.name} up`}
          className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold transition hover:border-accent hover:text-accent disabled:opacity-40"
        >
          Move up
        </button>
        <button
          type="button"
          onClick={() => handleMove("down")}
          disabled={disabled || position === total}
          aria-label={`Move ${category.name} down`}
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
    </li>
  );
}

export default function CategoriesManager({
  kind,
  categories,
}: {
  kind: CategoryKind;
  categories: AdminCategory[];
}) {
  const router = useRouter();
  const config = CATEGORY_KINDS[kind];
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  async function handleAdd() {
    setAdding(true);
    setMessage(null);
    const result = await addCategory(kind, name);
    setAdding(false);

    if (!result.ok) {
      setMessage({ type: "error", text: result.error });
      return;
    }

    setName("");
    setMessage({ type: "success", text: "Category added." });
    router.refresh();
  }

  return (
    <section
      aria-labelledby={`${kind}-categories-heading`}
      className="rounded-2xl border border-border bg-surface p-5"
    >
      <h2 id={`${kind}-categories-heading`} className="text-lg font-semibold">
        {config.label}
      </h2>
      <p className="mt-1 text-sm text-muted">
        Used to group and filter {config.items} on the website. Deleting a
        category never deletes the {config.items} in it.
      </p>

      <div className="mt-4">
        <label htmlFor={`new-${kind}-category`} className="text-sm font-medium">
          New category
        </label>
        <div className="mt-1 flex flex-wrap gap-2">
          <input
            id={`new-${kind}-category`}
            type="text"
            value={name}
            maxLength={MAX_CATEGORY_NAME_LENGTH}
            onChange={(event) => setName(event.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={handleAdd}
            disabled={adding}
            className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            {adding ? "Adding…" : "Add"}
          </button>
        </div>
        <StatusLine message={message} />
      </div>

      {categories.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No categories yet.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {categories.map((category, index) => (
            <CategoryItem
              key={category.id}
              kind={kind}
              category={category}
              position={index + 1}
              total={categories.length}
            />
          ))}
        </ul>
      )}
    </section>
  );
}