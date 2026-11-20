"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  cleanEducation,
  MAX_EDUCATION_ENTRIES,
  type EducationInput,
  type EducationSaveResult,
} from "@/lib/validations/education";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Every action starts with requireAdmin(), because server actions can be
// called directly and must never trust the page that rendered the button.

export async function addEducation(
  input: EducationInput
): Promise<EducationSaveResult> {
  const { supabase } = await requireAdmin();
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid request." };
  }

  const cleaned = cleanEducation(input);
  if (!cleaned.ok) return { ok: false, fieldErrors: cleaned.fieldErrors };

  const { count, error: countError } = await supabase
    .from("education")
    .select("id", { count: "exact", head: true });

  if (countError) return { ok: false, error: "Could not add the entry." };
  if ((count ?? 0) >= MAX_EDUCATION_ENTRIES) {
    return {
      ok: false,
      error: `You can have at most ${MAX_EDUCATION_ENTRIES} entries.`,
    };
  }

  const { data: last } = await supabase
    .from("education")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const sortOrder = ((last?.sort_order as number | undefined) ?? 0) + 1;

  const { error } = await supabase
    .from("education")
    .insert({ ...cleaned.data, sort_order: sortOrder });

  if (error) return { ok: false, error: "Could not add the entry." };

  updateTag("education");
  return { ok: true };
}

export async function updateEducation(
  id: string,
  input: EducationInput
): Promise<EducationSaveResult> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) return { ok: false, error: "Invalid entry." };
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid request." };
  }

  const cleaned = cleanEducation(input);
  if (!cleaned.ok) return { ok: false, fieldErrors: cleaned.fieldErrors };

  const { data, error } = await supabase
    .from("education")
    .update(cleaned.data)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) return { ok: false, error: "Could not save the changes." };
  if (!data) return { ok: false, error: "That entry no longer exists." };

  updateTag("education");
  return { ok: true };
}

export async function deleteEducation(id: string): Promise<EducationSaveResult> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) return { ok: false, error: "Invalid entry." };

  const { error } = await supabase.from("education").delete().eq("id", id);
  if (error) return { ok: false, error: "Could not delete the entry." };

  updateTag("education");
  return { ok: true };
}

export async function moveEducation(
  id: string,
  direction: "up" | "down"
): Promise<EducationSaveResult> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) return { ok: false, error: "Invalid entry." };
  if (direction !== "up" && direction !== "down") {
    return { ok: false, error: "Invalid direction." };
  }

  const { data: rows, error: listError } = await supabase
    .from("education")
    .select("id, sort_order")
    .order("sort_order")
    .order("created_at");

  if (listError || !rows) return { ok: false, error: "Could not reorder." };

  const index = rows.findIndex((row) => row.id === id);
  if (index < 0) return { ok: false, error: "That entry no longer exists." };

  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= rows.length) return { ok: true };

  const reordered = [...rows];
  [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

  // Write sequential positions (only the rows that changed).
  const updates = reordered
    .map((row, position) =>
      row.sort_order === position
        ? null
        : supabase.from("education").update({ sort_order: position }).eq("id", row.id)
    )
    .filter((update) => update !== null);

  const results = await Promise.all(updates);
  if (results.some((result) => result.error)) {
    return { ok: false, error: "Could not reorder." };
  }

  updateTag("education");
  return { ok: true };
}