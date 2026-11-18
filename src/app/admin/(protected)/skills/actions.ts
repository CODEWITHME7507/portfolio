"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  cleanSkill,
  MAX_SKILLS,
  SUGGESTED_SKILL_CATEGORIES,
  type SkillInput,
  type SkillSaveResult,
} from "@/lib/validations/skill";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DUPLICATE_MESSAGE = "That skill already exists in this category.";

// Every action starts with requireAdmin(), because server actions can be
// called directly and must never trust the page that rendered the button.

// "sql" and "SQL" must not become two different groups. If the category
// already exists (or is one of the suggested ones), its spelling is reused.
async function resolveCategory(
  supabase: SupabaseClient,
  category: string
): Promise<string> {
  const { data } = await supabase.from("skills").select("category");
  const known = [
    ...(data ?? []).map((row) => row.category as string),
    ...SUGGESTED_SKILL_CATEGORIES,
  ];
  const lower = category.toLowerCase();
  return known.find((existing) => existing.toLowerCase() === lower) ?? category;
}

export async function addSkill(input: SkillInput): Promise<SkillSaveResult> {
  const { supabase } = await requireAdmin();
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid request." };
  }

  const cleaned = cleanSkill(input);
  if (!cleaned.ok) return { ok: false, fieldErrors: cleaned.fieldErrors };

  const { count, error: countError } = await supabase
    .from("skills")
    .select("id", { count: "exact", head: true });

  if (countError) return { ok: false, error: "Could not add the skill." };
  if ((count ?? 0) >= MAX_SKILLS) {
    return { ok: false, error: `You can have at most ${MAX_SKILLS} skills.` };
  }

  const category = await resolveCategory(supabase, cleaned.data.category);

  const { data: last } = await supabase
    .from("skills")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const sortOrder = ((last?.sort_order as number | undefined) ?? 0) + 1;

  const { error } = await supabase
    .from("skills")
    .insert({ ...cleaned.data, category, sort_order: sortOrder });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, fieldErrors: { name: DUPLICATE_MESSAGE } };
    }
    return { ok: false, error: "Could not add the skill." };
  }

  updateTag("skills");
  return { ok: true };
}

export async function updateSkill(
  id: string,
  input: SkillInput
): Promise<SkillSaveResult> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) return { ok: false, error: "Invalid skill." };
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid request." };
  }

  const cleaned = cleanSkill(input);
  if (!cleaned.ok) return { ok: false, fieldErrors: cleaned.fieldErrors };

  const category = await resolveCategory(supabase, cleaned.data.category);

  const { data, error } = await supabase
    .from("skills")
    .update({ ...cleaned.data, category })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return { ok: false, fieldErrors: { name: DUPLICATE_MESSAGE } };
    }
    return { ok: false, error: "Could not save the changes." };
  }
  if (!data) return { ok: false, error: "That skill no longer exists." };

  updateTag("skills");
  return { ok: true };
}

export async function deleteSkill(id: string): Promise<SkillSaveResult> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) return { ok: false, error: "Invalid skill." };

  const { error } = await supabase.from("skills").delete().eq("id", id);
  if (error) return { ok: false, error: "Could not delete the skill." };

  updateTag("skills");
  return { ok: true };
}

// Moves a skill up or down within its own category.
export async function moveSkill(
  id: string,
  direction: "up" | "down"
): Promise<SkillSaveResult> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) return { ok: false, error: "Invalid skill." };
  if (direction !== "up" && direction !== "down") {
    return { ok: false, error: "Invalid direction." };
  }

  const { data: rows, error: listError } = await supabase
    .from("skills")
    .select("id, category, sort_order")
    .order("sort_order")
    .order("created_at");

  if (listError || !rows) return { ok: false, error: "Could not reorder." };

  const index = rows.findIndex((row) => row.id === id);
  if (index < 0) return { ok: false, error: "That skill no longer exists." };

  const category = rows[index].category;
  let target = -1;

  if (direction === "up") {
    for (let i = index - 1; i >= 0; i -= 1) {
      if (rows[i].category === category) {
        target = i;
        break;
      }
    }
  } else {
    for (let i = index + 1; i < rows.length; i += 1) {
      if (rows[i].category === category) {
        target = i;
        break;
      }
    }
  }

  if (target < 0) return { ok: true };

  const reordered = [...rows];
  [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

  // Write sequential positions (only the rows that changed).
  const updates = reordered
    .map((row, position) =>
      row.sort_order === position
        ? null
        : supabase.from("skills").update({ sort_order: position }).eq("id", row.id)
    )
    .filter((update) => update !== null);

  const results = await Promise.all(updates);
  if (results.some((result) => result.error)) {
    return { ok: false, error: "Could not reorder." };
  }

  updateTag("skills");
  return { ok: true };
}