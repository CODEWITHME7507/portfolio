"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  cleanSettings,
  type SettingsInput,
  type SettingsSaveResult,
} from "@/lib/validations/settings";

// Every action starts with requireAdmin(), because server actions can be
// called directly and must never trust the page that rendered the button.

export async function saveSettings(
  input: SettingsInput
): Promise<SettingsSaveResult> {
  const { supabase } = await requireAdmin();

  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid request." };
  }

  const cleaned = cleanSettings(input);
  if (!cleaned.ok) return { ok: false, fieldErrors: cleaned.fieldErrors };

  // The settings are one single row (id = 1). "upsert" updates it, or creates
  // it if it is somehow missing.
  const { error } = await supabase
    .from("website_settings")
    .upsert({ id: 1, ...cleaned.data }, { onConflict: "id" });

  if (error) {
    return { ok: false, error: "Could not save the settings. Please try again." };
  }

  updateTag("settings");
  return { ok: true };
}