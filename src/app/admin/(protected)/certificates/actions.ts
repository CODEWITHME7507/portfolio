"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  cleanCertificateFields,
  isValidCertificateImagePath,
  MAX_CERTIFICATES,
  type CertificateSaveInput,
  type CertificateSaveResult,
} from "@/lib/validations/certificate";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // matches the public-media bucket limit

// Every action starts with requireAdmin(), because server actions can be
// called directly and must never trust the page that rendered the button.
//
// The browser uploads the certificate image straight to the public-media
// bucket (using your admin login) under certificates/<certificate id>/.
// These actions then check everything again before saving.

async function checkImage(
  supabase: SupabaseClient,
  certificateId: string,
  path: unknown
): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  if (typeof path !== "string" || !isValidCertificateImagePath(certificateId, path)) {
    return { ok: false, error: "Invalid upload." };
  }

  const folder = `certificates/${certificateId}`;
  const storedName = path.slice(folder.length + 1);
  const { data: files, error } = await supabase.storage
    .from("public-media")
    .list(folder, { search: storedName, limit: 10 });

  const found = files?.find((file) => file.name === storedName);
  if (error || !found) {
    return { ok: false, error: "The uploaded image was not found." };
  }

  const size = (found.metadata as { size?: number } | null)?.size ?? 0;
  if (size <= 0) return { ok: false, error: "That image is empty." };
  if (size > MAX_IMAGE_BYTES) {
    return { ok: false, error: "The image must be 5 MB or smaller." };
  }

  return { ok: true, path };
}

// Removes an uploaded image that will not be used, but only if its path has
// exactly the shape this certificate's images have.
async function discardImage(
  supabase: SupabaseClient,
  certificateId: string,
  path: unknown
): Promise<void> {
  if (typeof path === "string" && isValidCertificateImagePath(certificateId, path)) {
    await supabase.storage.from("public-media").remove([path]);
  }
}

export async function createCertificate(
  input: CertificateSaveInput
): Promise<CertificateSaveResult> {
  const { supabase } = await requireAdmin();

  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid request." };
  }
  const id = typeof input.id === "string" ? input.id : "";
  if (!UUID_PATTERN.test(id)) return { ok: false, error: "Invalid certificate." };

  const imagePath = input.imagePath ?? null;

  const cleaned = cleanCertificateFields(input);
  if (!cleaned.ok) {
    await discardImage(supabase, id, imagePath);
    return { ok: false, fieldErrors: cleaned.fieldErrors };
  }

  const { count, error: countError } = await supabase
    .from("certifications")
    .select("id", { count: "exact", head: true });

  if (countError || (count ?? 0) >= MAX_CERTIFICATES) {
    await discardImage(supabase, id, imagePath);
    return {
      ok: false,
      error: countError
        ? "Could not save the certificate."
        : `You can have at most ${MAX_CERTIFICATES} certificates.`,
    };
  }

  let checkedPath: string | null = null;
  if (imagePath !== null) {
    const checked = await checkImage(supabase, id, imagePath);
    if (!checked.ok) {
      await discardImage(supabase, id, imagePath);
      return { ok: false, fieldErrors: { image: checked.error } };
    }
    checkedPath = checked.path;
  }

  const { error } = await supabase
    .from("certifications")
    .insert({ id, ...cleaned.data, image_path: checkedPath });

  if (error) {
    await discardImage(supabase, id, checkedPath);
    return {
      ok: false,
      error:
        error.code === "23505"
          ? "This certificate was already saved."
          : "Could not save the certificate. Please try again.",
    };
  }

  updateTag("certificates");
  return { ok: true, id };
}

export async function updateCertificate(
  input: CertificateSaveInput
): Promise<CertificateSaveResult> {
  const { supabase } = await requireAdmin();

  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid request." };
  }
  const id = typeof input.id === "string" ? input.id : "";
  if (!UUID_PATTERN.test(id)) return { ok: false, error: "Invalid certificate." };

  const imagePath = input.imagePath ?? null;

  const cleaned = cleanCertificateFields(input);
  if (!cleaned.ok) {
    await discardImage(supabase, id, imagePath);
    return { ok: false, fieldErrors: cleaned.fieldErrors };
  }

  const { data: existing, error: readError } = await supabase
    .from("certifications")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();

  if (readError || !existing) {
    await discardImage(supabase, id, imagePath);
    return { ok: false, error: "That certificate no longer exists." };
  }

  const oldPath = (existing.image_path as string | null) ?? null;
  let nextPath: string | null = oldPath;
  let newPath: string | null = null;

  if (imagePath !== null) {
    // A new image always wins over "remove the current image".
    const checked = await checkImage(supabase, id, imagePath);
    if (!checked.ok) {
      await discardImage(supabase, id, imagePath);
      return { ok: false, fieldErrors: { image: checked.error } };
    }
    newPath = checked.path;
    nextPath = checked.path;
  } else if (input.removeImage === true) {
    nextPath = null;
  }

  const { error } = await supabase
    .from("certifications")
    .update({ ...cleaned.data, image_path: nextPath })
    .eq("id", id);

  if (error) {
    await discardImage(supabase, id, newPath);
    return { ok: false, error: "Could not save the certificate. Please try again." };
  }

  // The change is saved, so the old image can go (only if it lives in this
  // certificate's own folder).
  if (oldPath && oldPath !== nextPath && oldPath.startsWith(`certificates/${id}/`)) {
    await supabase.storage.from("public-media").remove([oldPath]);
  }

  updateTag("certificates");
  return { ok: true, id };
}

export async function setCertificatePublished(
  id: string,
  publish: boolean
): Promise<void> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) throw new Error("Invalid certificate.");

  const { error } = await supabase
    .from("certifications")
    .update({ is_published: publish })
    .eq("id", id);

  if (error) throw new Error("Could not update the certificate.");
  updateTag("certificates");
}

export async function deleteCertificate(id: string): Promise<void> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) throw new Error("Invalid certificate.");

  // Read the image path first, because deleting the certificate removes the row.
  const { data: row, error: readError } = await supabase
    .from("certifications")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();

  if (readError) throw new Error("Could not read the certificate.");
  if (!row) return;

  const { error } = await supabase.from("certifications").delete().eq("id", id);
  if (error) throw new Error("Could not delete the certificate.");

  // Remove the image after the row is gone (only from this certificate's own
  // folder). If this fails, a harmless unused file stays in storage.
  const path = row.image_path as string | null;
  if (path && path.startsWith(`certificates/${id}/`)) {
    await supabase.storage.from("public-media").remove([path]);
  }

  updateTag("certificates");
}