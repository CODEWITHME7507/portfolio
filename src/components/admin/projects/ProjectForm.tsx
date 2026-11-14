"use client";

import Link from "next/link";
import { useActionState } from "react";
import type {
  ProjectFormState,
  ProjectFormValues,
} from "@/lib/validations/project";

type Props = {
  action: (
    state: ProjectFormState,
    formData: FormData
  ) => Promise<ProjectFormState>;
  initial: ProjectFormValues;
  categories: { id: string; name: string }[];
  submitLabel: string;
};

const inputClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm";

type FieldProps = {
  name: keyof ProjectFormValues & string;
  label: string;
  hint?: string;
  error?: string;
};

function describedBy(name: string, hint?: string, error?: string) {
  const ids = [hint ? `${name}-hint` : "", error ? `${name}-error` : ""];
  return ids.filter(Boolean).join(" ") || undefined;
}

function FieldText({
  name,
  label,
  hint,
  error,
  defaultValue,
  type = "text",
  maxLength,
  placeholder,
}: FieldProps & {
  defaultValue: string;
  type?: string;
  maxLength?: number;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, hint, error)}
        className={inputClass}
      />
      {hint && (
        <p id={`${name}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} role="alert" className="mt-1 text-sm text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}

function FieldArea({
  name,
  label,
  hint,
  error,
  defaultValue,
  rows = 4,
}: FieldProps & { defaultValue: string; rows?: number }) {
  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, hint, error)}
        className={inputClass}
      />
      {hint && (
        <p id={`${name}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} role="alert" className="mt-1 text-sm text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="space-y-5 rounded-2xl border border-border bg-surface p-5">
      <legend className="px-2 text-sm font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

export default function ProjectForm({
  action,
  initial,
  categories,
  submitLabel,
}: Props) {
  const [state, formAction, pending] = useActionState<ProjectFormState, FormData>(
    action,
    {}
  );

  const values = state.values ?? initial;
  const errors = state.fieldErrors ?? {};

  return (
    // The key remounts the form after each response so the fields show the
    // values that came back from the server.
    <form key={state.attempt ?? 0} action={formAction} className="space-y-6" noValidate>
      {state.error && (
        <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-500">
          {state.error}
        </p>
      )}
      {state.saved && (
        <p role="status" className="rounded-xl border border-green-500/40 bg-green-500/10 p-3 text-sm text-green-500">
          Saved.
        </p>
      )}
      {Object.keys(errors).length > 0 && (
        <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-500">
          Please fix the highlighted fields below.
        </p>
      )}

      <Section title="Basics">
        <FieldText
          name="title"
          label="Title"
          defaultValue={values.title}
          error={errors.title}
          maxLength={150}
        />
        <FieldText
          name="slug"
          label="Web address"
          hint="Leave empty to create it from the title. The project will be at /projects/your-address."
          defaultValue={values.slug}
          error={errors.slug}
          maxLength={80}
        />
        <div>
          <label htmlFor="category_id" className="text-sm font-medium">
            Category
          </label>
          <select
            id="category_id"
            name="category_id"
            defaultValue={values.category_id}
            aria-invalid={errors.category_id ? true : undefined}
            className={inputClass}
          >
            <option value="">No category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {errors.category_id && (
            <p role="alert" className="mt-1 text-sm text-red-500">
              {errors.category_id}
            </p>
          )}
        </div>
        <FieldText
          name="project_date"
          label="Project date"
          type="date"
          defaultValue={values.project_date}
          error={errors.project_date}
        />
        <FieldArea
          name="description"
          label="Short description"
          hint="Shown on the project card and at the top of the project page."
          defaultValue={values.description}
          error={errors.description}
          rows={3}
        />
      </Section>

      <Section title="Project details">
        <FieldArea name="business_problem" label="Business problem" defaultValue={values.business_problem} error={errors.business_problem} />
        <FieldArea name="objectives" label="Objectives" defaultValue={values.objectives} error={errors.objectives} />
        <FieldArea name="dataset_description" label="Dataset description" defaultValue={values.dataset_description} error={errors.dataset_description} />
        <FieldArea name="analysis_process" label="Analysis process" defaultValue={values.analysis_process} error={errors.analysis_process} rows={6} />
        <FieldArea name="key_findings" label="Key findings" defaultValue={values.key_findings} error={errors.key_findings} />
        <FieldArea name="recommendations" label="Business recommendations" defaultValue={values.recommendations} error={errors.recommendations} />
      </Section>

      <Section title="Tools and links">
        <FieldText
          name="tools"
          label="Tools used"
          hint="Separate with commas, for example: Power BI, Excel, SQL"
          defaultValue={values.tools}
          error={errors.tools}
        />
        <FieldText
          name="github_url"
          label="GitHub link"
          placeholder="https://github.com/you/project"
          defaultValue={values.github_url}
          error={errors.github_url}
          maxLength={300}
        />
      </Section>

      <Section title="Visibility">
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="is_featured"
            defaultChecked={values.is_featured}
            className="mt-0.5 h-4 w-4"
          />
          <span>
            <span className="font-medium">Featured</span>
            <span className="block text-muted">
              Shown first in the list, with a Featured badge.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="is_published"
            defaultChecked={values.is_published}
            className="mt-0.5 h-4 w-4"
          />
          <span>
            <span className="font-medium">Published</span>
            <span className="block text-muted">
              Visitors can see it. Leave unticked to keep it as a draft.
            </span>
          </span>
        </label>
      </Section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {pending ? "Saving…" : submitLabel}
        </button>
        <Link
          href="/admin/projects"
          className="rounded-full border border-border px-5 py-2.5 text-sm text-muted transition hover:text-foreground"
        >
          Back to projects
        </Link>
      </div>
    </form>
  );
}