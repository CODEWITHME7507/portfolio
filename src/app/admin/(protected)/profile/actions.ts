"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  cleanProfile,
  isValidAvatarPath,
  type ProfileSaveInput,
  type ProfileSaveResult,
} from "@/lib/validations/profile";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // matches the public-media bucket limit

// Every action starts with requireAdmin(), because server actions can be
// called directly and must never trust the page that rendered the button.
//
// The browser uploads the photo straight to the public-media bucket (using
// your admin login) under profile/. This action then checks everything again
// before saving. It only ever changes the listed text columns and the photo
// path. It can never change whether an account is an admin.

async function checkAvatar(
  supabase: SupabaseClient,
  path: unknown
): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  if (typeof path !== "string" || !isValidAvatarPath(path)) {
    return { ok: false, error: "Invalid upload." };
  }

  const storedName = path.slice("profile/".length);
  const { data: files, error } = await supabase.storage
    .from("public-media")
    .list("profile", { search: storedName, limit: 10 });

  const found = files?.find((file) => file.name === storedName);
  if (error || !found) {
    return { ok: false, error: "The uploaded photo was not found." };
  }

  const size = (found.metadata as { size?: number } | null)?.size ?? 0;
  if (size <= 0) return { ok: false, error: "That photo is empty." };
  if (size > MAX_IMAGE_BYTES) {
    return { ok: false, error: "The photo must be 5 MB or smaller." };
  }

  return { ok: true, path };
}

// Removes an uploaded photo that will not be used (only if its path is valid).
async function discardAvatar(
  supabase: SupabaseClient,
  path: unknown
): Promise<void> {
  if (typeof path === "string" && isValidAvatarPath(path)) {
    await supabase.storage.from("public-media").remove([path]);
  }
}

export async function saveProfile(
  input: ProfileSaveInput
): Promise<ProfileSaveResult> {
  const { supabase, userId } = await requireAdmin();

  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid request." };
  }

  const avatarPath = input.avatarPath ?? null;

  const cleaned = cleanProfile(input);
  if (!cleaned.ok) {
    await discardAvatar(supabase, avatarPath);
    return { ok: false, fieldErrors: cleaned.fieldErrors };
  }

  const { data: existing, error: readError } = await supabase
    .from("profiles")
    .select("avatar_path")
    .eq("id", userId)
    .maybeSingle();

  if (readError || !existing) {
    await discardAvatar(supabase, avatarPath);
    return { ok: false, error: "Your profile could not be found." };
  }

  const oldPath = (existing.avatar_path as string | null) ?? null;
  let nextPath: string | null = oldPath;
  let newPath: string | null = null;

  if (avatarPath !== null) {
    // A new photo always wins over "remove the current photo".
    const checked = await checkAvatar(supabase, avatarPath);
    if (!checked.ok) {
      await discardAvatar(supabase, avatarPath);
      return { ok: false, fieldErrors: { avatar: checked.error } };
    }
    newPath = checked.path;
    nextPath = checked.path;
  } else if (input.removeAvatar === true) {
    nextPath = null;
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ ...cleaned.data, avatar_path: nextPath })
    .eq("id", userId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    await discardAvatar(supabase, newPath);
    return { ok: false, error: "Could not save your profile. Please try again." };
  }

  // The change is saved, so the old photo can go.
  if (oldPath && oldPath !== nextPath && oldPath.startsWith("profile/")) {
    await supabase.storage.from("public-media").remove([oldPath]);
  }

  updateTag("profile");
  return { ok: true };
}