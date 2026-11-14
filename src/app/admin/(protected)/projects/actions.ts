"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  parseProjectForm,
  type ProjectFormState,
  type ProjectFormValues,
} from "@/lib/validations/project";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Every action starts with requireAdmin(), because server actions can be
// called directly and must never trust the page that rendered the button.

function saveFailure(
  error: { code?: string },
  values: ProjectFormValues,
  attempt: number
): ProjectFormState {
  // 23505 = a value that must be unique (the web address) already exists.
  if (error.code === "23505") {
    return {
      fieldErrors: { slug: "That web address is already used by another project." },
      values,
      attempt,
    };
  }
  return {
    error: "Could not save the project. Please check the form and try again.",
    values,
    attempt,
  };
}

export async function createProject(
  previous: ProjectFormState,
  formData: FormData
): Promise<ProjectFormState> {
  const { supabase } = await requireAdmin();
  const attempt = (previous.attempt ?? 0) + 1;

  const parsed = parseProjectForm(formData);
  if (!parsed.ok) {
    return { fieldErrors: parsed.fieldErrors, values: parsed.values, attempt };
  }

  const { data, error } = await supabase
    .from("projects")
    .insert(parsed.data)
    .select("id")
    .single();

  if (error || !data) return saveFailure(error ?? {}, parsed.values, attempt);

  updateTag("projects");
  redirect(`/admin/projects/${data.id}?created=1`);
}

export async function updateProject(
  id: string,
  previous: ProjectFormState,
  formData: FormData
): Promise<ProjectFormState> {
  const { supabase } = await requireAdmin();
  const attempt = (previous.attempt ?? 0) + 1;

  if (!UUID_PATTERN.test(id)) {
    return { error: "Invalid project.", attempt };
  }

  const parsed = parseProjectForm(formData);
  if (!parsed.ok) {
    return { fieldErrors: parsed.fieldErrors, values: parsed.values, attempt };
  }

  const { data, error } = await supabase
    .from("projects")
    .update(parsed.data)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) return saveFailure(error, parsed.values, attempt);
  if (!data) {
    return { error: "That project no longer exists.", values: parsed.values, attempt };
  }

  updateTag("projects");
  return { saved: true, values: parsed.values, attempt };
}

export async function setProjectPublished(
  id: string,
  publish: boolean
): Promise<void> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) throw new Error("Invalid project.");

  const { error } = await supabase
    .from("projects")
    .update({ is_published: publish })
    .eq("id", id);

  if (error) throw new Error("Could not update the project.");
  updateTag("projects");
}

export async function deleteProject(id: string): Promise<void> {
  const { supabase } = await requireAdmin();
  if (!UUID_PATTERN.test(id)) throw new Error("Invalid project.");

  // Read the file paths first, because deleting the project removes the rows
  // that list them.
  const [project, images, resources] = await Promise.all([
    supabase.from("projects").select("thumbnail_path").eq("id", id).maybeSingle(),
    supabase.from("project_images").select("storage_path").eq("project_id", id),
    supabase.from("project_resources").select("file_path").eq("project_id", id),
  ]);

  if (project.error || images.error || resources.error) {
    throw new Error("Could not read the project's files.");
  }

  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw new Error("Could not delete the project.");

  // Remove the files after the rows are gone. If this step fails, harmless
  // unused files stay in storage, but no page is ever left pointing at them.
  const publicPaths = [
    project.data?.thumbnail_path,
    ...(images.data ?? []).map((row) => row.storage_path),
  ].filter((path): path is string => Boolean(path));

  const privatePaths = (resources.data ?? [])
    .map((row) => row.file_path)
    .filter((path): path is string => Boolean(path));

  if (publicPaths.length > 0) {
    await supabase.storage.from("public-media").remove(publicPaths);
  }
  if (privatePaths.length > 0) {
    await supabase.storage.from("resources").remove(privatePaths);
  }

  updateTag("projects");
}