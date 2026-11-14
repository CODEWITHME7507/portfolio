import Link from "next/link";
import { NOTE_SORTS, type NoteSort } from "@/lib/data/notes";
import type { CategoryRef } from "@/types/content";
import { NOTE_FILE_TYPES } from "@/types/note";

type Props = {
  categories: CategoryRef[];
  values: { q: string; category: string; type: string; sort: NoteSort };
};

const fieldClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm";

export default function NoteFilters({ categories, values }: Props) {
  return (
    <form
      action="/notes"
      method="get"
      role="search"
      className="grid gap-4 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]"
    >
      <div>
        <label htmlFor="q" className="text-sm font-medium">
          Search
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={values.q}
          maxLength={100}
          placeholder="Search notes…"
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor="category" className="text-sm font-medium">
          Category
        </label>
        <select
          id="category"
          name="category"
          defaultValue={values.category}
          className={fieldClass}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="type" className="text-sm font-medium">
          File type
        </label>
        <select
          id="type"
          name="type"
          defaultValue={values.type}
          className={fieldClass}
        >
          <option value="">All types</option>
          {Object.entries(NOTE_FILE_TYPES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="sort" className="text-sm font-medium">
          Sort by
        </label>
        <select
          id="sort"
          name="sort"
          defaultValue={values.sort}
          className={fieldClass}
        >
          {Object.entries(NOTE_SORTS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-end gap-2">
        <button
          type="submit"
          className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
        >
          Apply
        </button>
        <Link
          href="/notes"
          className="rounded-full border border-border px-4 py-2.5 text-sm text-muted transition hover:text-foreground"
        >
          Reset
        </Link>
      </div>
    </form>
  );
}