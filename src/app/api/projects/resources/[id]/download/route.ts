import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The signed link stops working after this many seconds.
const LINK_LIFETIME_SECONDS = 60;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const supabase = createAdminClient();

  const { data: resource, error } = await supabase
    .from("project_resources")
    .select("id, file_path, file_name, project:projects(is_published)")
    .eq("id", id)
    .maybeSingle();

  if (error || !resource) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Only files of PUBLISHED projects can be downloaded.
  const project = (
    Array.isArray(resource.project) ? resource.project[0] : resource.project
  ) as { is_published: boolean } | null | undefined;

  if (!project?.is_published) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("resources")
    .createSignedUrl(resource.file_path, LINK_LIFETIME_SECONDS, {
      download: resource.file_name ?? true,
    });

  if (signError || !signed) {
    return NextResponse.json({ error: "File unavailable" }, { status: 404 });
  }

  // Count the download only after the file link was created successfully.
  await supabase.rpc("increment_project_resource_download", {
    p_id: resource.id,
  });

  const response = NextResponse.redirect(signed.signedUrl, 302);
  response.headers.set("Cache-Control", "no-store");
  return response;
}