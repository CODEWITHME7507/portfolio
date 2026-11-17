"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  parseVideoForm,
  type VideoFormState,
  type VideoFormValues,
} from "@/lib/validations/video";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Every action starts with requireAdmin(), because server actions can be
// called directly and must never trust the page that rendered the button.

function saveFailure(
  error: { code?: string },
  values: VideoFormValues,
  attempt: number
): VideoFormState {
  // 23505 = a value that must be unique (the web address) already exists.
  if (error.code === "23505") {
    return {
      fieldErrors: { slug: "That web address is already used by another video." },
      values,
      attempt,
    };
  }
  return {
    error: "Could not save the video. Please check the form and try again.",
    values,
    attempt,
  };
}

export async function createVideo(
  previous: VideoFormState,
  formData: FormData
): Promise<VideoFormState> {
  const { supabase } = await requireAdmin();
  const attempt = (previous.attempt ?? 0) + 1;

  const parsed = parseVideoForm(formData);
  if (!parsed.ok) {
    return { fieldErrors: parsed.fieldErrors, values: parsed.values, attempt };
  }

  const { data, error } = await supabase
    .from("videos")
    .insert(parsed.data)
    .select("id")
    .single();

  if (error || !data) return saveFailure(error ?? {}, parsed.values, attempt);

  updateTag("videos");
  redirect(`/admin/videos/${data.id}?created=1`);
}

export async function updateVideo(
  id: string,
  previous: VideoFormState,
  formData: FormData
): Promise<VideoFormState> {
  const { supabase } = await requireAdmin();
  const attempt = (previous.attempt ?? 0) + 1;

  if (!UUID_PATTERN.test(id)) {
    return { error: "Invalid video.", attempt };
  }

  const parsed = parseVideoForm(formData);
  if (!parsed.ok) {
    return { fieldErrors: parsed.fieldErrors, values: parsed.values, attempt };
  }

  const { data, error } = await supabase
    .from("videos")
    .update(parsed.data)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) return saveFailure(error, parsed.values, attempt);
  if (!data) {
    return { error: "That video no longer exists.", values: parsed.values, attempt };
  }

  updateTag("videos");
  return { saved: true, values: parsed.values, attempt };
}

export async function setVideoPublished(
  id: string,
  publish: boolean
): Promise<void> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) throw new Error("Invalid video.");

  const { error } = await supabase
    .from("videos")
    .update({ is_published: publish })
    .eq("id", id);

  if (error) throw new Error("Could not update the video.");
  updateTag("videos");
}

export async function deleteVideo(id: string): Promise<void> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) throw new Error("Invalid video.");

  // Videos are YouTube links only, so there are no stored files to clean up.
  const { error } = await supabase.from("videos").delete().eq("id", id);
  if (error) throw new Error("Could not delete the video.");

  updateTag("videos");
}