"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  addSkill,
  deleteSkill,
  moveSkill,
  updateSkill,
} from "@/app/admin/(protected)/skills/actions";
import type { AdminSkill } from "@/lib/data/admin-skills";
import {
  MAX_SKILL_CATEGORY_LENGTH,
  MAX_SKILL_DESCRIPTION_LENGTH,
  MAX_SKILL_NAME_LENGTH,
  SKILL_LEVELS,
  SUGGESTED_SKILL_CATEGORIES,
  type SkillFieldErrors,
} from "@/lib/validations/skill";

type Message = { type: "error" | "success"; text: string };

const inputClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm";

const CATEGORY_LIST_ID = "skill-category-options";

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

function SkillItem({
  skill,
  position,
  total,
}: {
  skill: AdminSkill;
  position: number;
  total: number;
}) {
  const router = useRouter();
  const [category, setCategory] = useState(skill.category);
  const [name, setName] = useState(skill.name);
  const [level, setLevel] = useState<string>(skill.proficiency);
  const [description, setDescription] = useState(skill.description ?? "");
  const [isPublished, setIsPublished] = useState(skill.is_published);
  const [busy, setBusy] = useState<"save" | "move" | "delete" | null>(null);
  const [errors, setErrors] = useState<SkillFieldErrors>({});
  const [message, setMessage] = useState<Message | null>(null);

  async function handleSave() {
    setBusy("save");
    setMessage(null);
    setErrors({});
    const result = await updateSkill(skill.id, {
      category,
      name,
      proficiency: level,
      description,
      isPublished,
    });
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
    const result = await moveSkill(skill.id, direction);
    setBusy(null);
    if (!result.ok) {
      setMessage({ type: "error", text: result.error ?? "Could not reorder." });
      return;
    }
    router.refresh();
  }

  async function handleDelete() {
    if (!window.confirm(`Delete “${skill.name}”? This cannot be undone.`)) return;
    setBusy("delete");
    setMessage(null);
    const result = await deleteSkill(skill.id);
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
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`name-${skill.id}`} className="text-sm font-medium">
            Skill
          </label>
          <input
            id={`name-${skill.id}`}
            type="text"
            value={name}
            maxLength={MAX_SKILL_NAME_LENGTH}
            onChange={(event) => setName(event.target.value)}
            className={inputClass}
          />
          <FieldError message={errors.name} />
        </div>
        <div>
          <label htmlFor={`category-${skill.id}`} className="text-sm font-medium">
            Category
          </label>
          <input
            id={`category-${skill.id}`}
            type="text"
            list={CATEGORY_LIST_ID}
            value={category}
            maxLength={MAX_SKILL_CATEGORY_LENGTH}
            onChange={(event) => setCategory(event.target.value)}
            className={inputClass}
          />
          <FieldError message={errors.category} />
        </div>
        <div>
          <label htmlFor={`level-${skill.id}`} className="text-sm font-medium">
            Level
          </label>
          <select
            id={`level-${skill.id}`}
            value={level}
            onChange={(event) => setLevel(event.target.value)}
            className={inputClass}
          >
            {SKILL_LEVELS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <FieldError message={errors.proficiency} />
        </div>
        <div className="flex items-end">
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(event) => setIsPublished(event.target.checked)}
              className="h-4 w-4"
            />
            Published
          </label>
        </div>
      </div>

      <div className="mt-3">
        <label htmlFor={`description-${skill.id}`} className="text-sm font-medium">
          Description (optional)
        </label>
        <input
          id={`description-${skill.id}`}
          type="text"
          value={description}
          maxLength={MAX_SKILL_DESCRIPTION_LENGTH}
          onChange={(event) => setDescription(event.target.value)}
          className={inputClass}
        />
        <FieldError message={errors.description} />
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
          onClick={() => handleMove("up")}
          disabled={disabled || position === 1}
          aria-label={`Move ${skill.name} up`}
          className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold transition hover:border-accent hover:text-accent disabled:opacity-40"
        >
          Move up
        </button>
        <button
          type="button"
          onClick={() => handleMove("down")}
          disabled={disabled || position === total}
          aria-label={`Move ${skill.name} down`}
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

export default function SkillsManager({ skills }: { skills: AdminSkill[] }) {
  const router = useRouter();

  const [category, setCategory] = useState("");
  const [name, setName] = useState("");
  const [level, setLevel] = useState<string>("Beginner");
  const [description, setDescription] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [adding, setAdding] = useState(false);
  const [errors, setErrors] = useState<SkillFieldErrors>({});
  const [message, setMessage] = useState<Message | null>(null);

  // Groups appear in the order their first skill appears.
  const groups: { category: string; skills: AdminSkill[] }[] = [];
  for (const skill of skills) {
    let group = groups.find((item) => item.category === skill.category);
    if (!group) {
      group = { category: skill.category, skills: [] };
      groups.push(group);
    }
    group.skills.push(skill);
  }

  // Suggestions for the category boxes: existing categories first.
  const existing = groups.map((group) => group.category);
  const lowerExisting = existing.map((value) => value.toLowerCase());
  const suggestions = [
    ...existing,
    ...SUGGESTED_SKILL_CATEGORIES.filter(
      (value) => !lowerExisting.includes(value.toLowerCase())
    ),
  ];

  async function handleAdd() {
    setAdding(true);
    setMessage(null);
    setErrors({});
    const result = await addSkill({
      category,
      name,
      proficiency: level,
      description,
      isPublished,
    });
    setAdding(false);

    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      setMessage({ type: "error", text: result.error ?? "Please fix the highlighted fields." });
      return;
    }

    setName("");
    setDescription("");
    setMessage({ type: "success", text: "Skill added." });
    router.refresh();
  }

  return (
    <div>
      <datalist id={CATEGORY_LIST_ID}>
        {suggestions.map((value) => (
          <option key={value} value={value} />
        ))}
      </datalist>

      <section
        aria-labelledby="add-skill-heading"
        className="rounded-2xl border border-border bg-surface p-5"
      >
        <h2 id="add-skill-heading" className="text-lg font-semibold">
          Add a skill
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="new-skill-category" className="text-sm font-medium">
              Category
            </label>
            <input
              id="new-skill-category"
              type="text"
              list={CATEGORY_LIST_ID}
              value={category}
              maxLength={MAX_SKILL_CATEGORY_LENGTH}
              onChange={(event) => setCategory(event.target.value)}
              className={inputClass}
            />
            <FieldError message={errors.category} />
          </div>
          <div>
            <label htmlFor="new-skill-name" className="text-sm font-medium">
              Skill
            </label>
            <input
              id="new-skill-name"
              type="text"
              value={name}
              maxLength={MAX_SKILL_NAME_LENGTH}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
            />
            <FieldError message={errors.name} />
          </div>
          <div>
            <label htmlFor="new-skill-level" className="text-sm font-medium">
              Level
            </label>
            <select
              id="new-skill-level"
              value={level}
              onChange={(event) => setLevel(event.target.value)}
              className={inputClass}
            >
              {SKILL_LEVELS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <FieldError message={errors.proficiency} />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 pb-2 text-sm">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(event) => setIsPublished(event.target.checked)}
                className="h-4 w-4"
              />
              Published
            </label>
          </div>
        </div>

        <div className="mt-3">
          <label htmlFor="new-skill-description" className="text-sm font-medium">
            Description (optional)
          </label>
          <input
            id="new-skill-description"
            type="text"
            value={description}
            maxLength={MAX_SKILL_DESCRIPTION_LENGTH}
            onChange={(event) => setDescription(event.target.value)}
            className={inputClass}
          />
          <FieldError message={errors.description} />
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={adding}
          className="mt-4 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {adding ? "Adding…" : "Add skill"}
        </button>
        <StatusLine message={message} />
      </section>

      {groups.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No skills yet.</p>
      ) : (
        <div className="mt-6 space-y-6">
          {groups.map((group, groupIndex) => (
            <section
              key={group.category}
              aria-labelledby={`group-${groupIndex}`}
              className="rounded-2xl border border-border bg-surface p-5"
            >
              <h2 id={`group-${groupIndex}`} className="text-lg font-semibold">
                {group.category}
              </h2>
              <ul className="mt-4 space-y-3">
                {group.skills.map((skill, index) => (
                  <SkillItem
                    key={skill.id}
                    skill={skill}
                    position={index + 1}
                    total={group.skills.length}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}