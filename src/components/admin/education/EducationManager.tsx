"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  addEducation,
  deleteEducation,
  moveEducation,
  updateEducation,
} from "@/app/admin/(protected)/education/actions";
import type { AdminEducation } from "@/lib/data/admin-education";
import {
  MAX_EDUCATION_DEGREE_LENGTH,
  MAX_EDUCATION_DESCRIPTION_LENGTH,
  MAX_EDUCATION_FIELD_LENGTH,
  MAX_EDUCATION_INSTITUTION_LENGTH,
  type EducationFieldErrors,
  type EducationInput,
} from "@/lib/validations/education";

type Message = { type: "error" | "success"; text: string };

const inputClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm";

const EMPTY_VALUES: EducationInput = {
  institution: "",
  degree: "",
  fieldOfStudy: "",
  startDate: "",
  endDate: "",
  description: "",
  isPublished: true,
};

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

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-sm text-red-500">
      {message}
    </p>
  );
}

// The fields are the same for a new entry and for an existing one.
function EntryFields({
  idPrefix,
  values,
  errors,
  onChange,
}: {
  idPrefix: string;
  values: EducationInput;
  errors: EducationFieldErrors;
  onChange: (patch: Partial<EducationInput>) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor={`${idPrefix}-institution`} className="text-sm font-medium">
          Institution
        </label>
        <input
          id={`${idPrefix}-institution`}
          type="text"
          value={values.institution}
          maxLength={MAX_EDUCATION_INSTITUTION_LENGTH}
          onChange={(event) => onChange({ institution: event.target.value })}
          className={inputClass}
        />
        <FieldError message={errors.institution} />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-degree`} className="text-sm font-medium">
          Degree or course
        </label>
        <input
          id={`${idPrefix}-degree`}
          type="text"
          value={values.degree}
          maxLength={MAX_EDUCATION_DEGREE_LENGTH}
          onChange={(event) => onChange({ degree: event.target.value })}
          className={inputClass}
        />
        <FieldError message={errors.degree} />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-field`} className="text-sm font-medium">
          Field of study (optional)
        </label>
        <input
          id={`${idPrefix}-field`}
          type="text"
          value={values.fieldOfStudy}
          maxLength={MAX_EDUCATION_FIELD_LENGTH}
          onChange={(event) => onChange({ fieldOfStudy: event.target.value })}
          className={inputClass}
        />
        <FieldError message={errors.fieldOfStudy} />
      </div>

      <div className="flex items-end">
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input
            type="checkbox"
            checked={values.isPublished}
            onChange={(event) => onChange({ isPublished: event.target.checked })}
            className="h-4 w-4"
          />
          Published
        </label>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-start`} className="text-sm font-medium">
          Start date (optional)
        </label>
        <input
          id={`${idPrefix}-start`}
          type="date"
          value={values.startDate}
          onChange={(event) => onChange({ startDate: event.target.value })}
          className={inputClass}
        />
        <FieldError message={errors.startDate} />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-end`} className="text-sm font-medium">
          End date (optional)
        </label>
        <input
          id={`${idPrefix}-end`}
          type="date"
          value={values.endDate}
          onChange={(event) => onChange({ endDate: event.target.value })}
          aria-describedby={`${idPrefix}-end-hint`}
          className={inputClass}
        />
        <p id={`${idPrefix}-end-hint`} className="mt-1 text-xs text-muted">
          Leave empty if it is still ongoing.
        </p>
        <FieldError message={errors.endDate} />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor={`${idPrefix}-description`} className="text-sm font-medium">
          Description (optional)
        </label>
        <textarea
          id={`${idPrefix}-description`}
          rows={2}
          value={values.description}
          maxLength={MAX_EDUCATION_DESCRIPTION_LENGTH}
          onChange={(event) => onChange({ description: event.target.value })}
          className={inputClass}
        />
        <FieldError message={errors.description} />
      </div>
    </div>
  );
}

function EntryItem({
  entry,
  position,
  total,
}: {
  entry: AdminEducation;
  position: number;
  total: number;
}) {
  const router = useRouter();
  const [values, setValues] = useState<EducationInput>({
    institution: entry.institution,
    degree: entry.degree,
    fieldOfStudy: entry.field_of_study ?? "",
    startDate: entry.start_date ?? "",
    endDate: entry.end_date ?? "",
    description: entry.description ?? "",
    isPublished: entry.is_published,
  });
  const [busy, setBusy] = useState<"save" | "move" | "delete" | null>(null);
  const [errors, setErrors] = useState<EducationFieldErrors>({});
  const [message, setMessage] = useState<Message | null>(null);

  function change(patch: Partial<EducationInput>) {
    setValues((current) => ({ ...current, ...patch }));
  }

  async function handleSave() {
    setBusy("save");
    setMessage(null);
    setErrors({});
    const result = await updateEducation(entry.id, values);
    setBusy(null);

    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      setMessage({ type: "error", text: result.error ?? "Please fix the highlighted fields." });
      return;
    }
    setMessage({ type: "success", text: "Saved." });
    router.refresh();
  }

  async function handleMove(direction: "up" | "down") {
    setBusy("move");
    setMessage(null);
    const result = await moveEducation(entry.id, direction);
    setBusy(null);
    if (!result.ok) {
      setMessage({ type: "error", text: result.error ?? "Could not reorder." });
      return;
    }
    router.refresh();
  }

  async function handleDelete() {
    if (!window.confirm(`Delete “${entry.degree}” at ${entry.institution}? This cannot be undone.`)) {
      return;
    }
    setBusy("delete");
    setMessage(null);
    const result = await deleteEducation(entry.id);
    setBusy(null);
    if (!result.ok) {
      setMessage({ type: "error", text: result.error ?? "Could not delete." });
      return;
    }
    router.refresh();
  }

  const disabled = busy !== null;

  return (
    <li className="rounded-xl border border-border bg-background p-4">
      <EntryFields
        idPrefix={`entry-${entry.id}`}
        values={values}
        errors={errors}
        onChange={change}
      />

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
          onClick={() => handleMove("up")}
          disabled={disabled || position === 1}
          aria-label={`Move ${entry.degree} up`}
          className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold transition hover:border-accent hover:text-accent disabled:opacity-40"
        >
          Move up
        </button>
        <button
          type="button"
          onClick={() => handleMove("down")}
          disabled={disabled || position === total}
          aria-label={`Move ${entry.degree} down`}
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

export default function EducationManager({
  entries,
}: {
  entries: AdminEducation[];
}) {
  const router = useRouter();
  const [values, setValues] = useState<EducationInput>(EMPTY_VALUES);
  const [adding, setAdding] = useState(false);
  const [errors, setErrors] = useState<EducationFieldErrors>({});
  const [message, setMessage] = useState<Message | null>(null);

  function change(patch: Partial<EducationInput>) {
    setValues((current) => ({ ...current, ...patch }));
  }

  async function handleAdd() {
    setAdding(true);
    setMessage(null);
    setErrors({});
    const result = await addEducation(values);
    setAdding(false);

    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      setMessage({ type: "error", text: result.error ?? "Please fix the highlighted fields." });
      return;
    }

    setValues(EMPTY_VALUES);
    setMessage({ type: "success", text: "Entry added." });
    router.refresh();
  }

  return (
    <div>
      <section
        aria-labelledby="add-education-heading"
        className="rounded-2xl border border-border bg-surface p-5"
      >
        <h2 id="add-education-heading" className="text-lg font-semibold">
          Add an entry
        </h2>
        <div className="mt-4">
          <EntryFields
            idPrefix="new"
            values={values}
            errors={errors}
            onChange={change}
          />
        </div>
        <button
          type="button"
          onClick={handleAdd}
          disabled={adding}
          className="mt-4 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {adding ? "Adding…" : "Add entry"}
        </button>
        <StatusLine message={message} />
      </section>

      {entries.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No education entries yet.</p>
      ) : (
        <section
          aria-labelledby="education-list-heading"
          className="mt-6 rounded-2xl border border-border bg-surface p-5"
        >
          <h2 id="education-list-heading" className="text-lg font-semibold">
            Your entries
          </h2>
          <ul className="mt-4 space-y-3">
            {entries.map((entry, index) => (
              <EntryItem
                key={entry.id}
                entry={entry}
                position={index + 1}
                total={entries.length}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}