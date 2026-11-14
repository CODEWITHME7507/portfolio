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

  // Only published notes can be downloaded.
  const { data: note, error } = await supabase
    .from("notes")
    .select("id, file_path, file_name")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();

  if (error || !note) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("resources")
    .createSignedUrl(note.file_path, LINK_LIFETIME_SECONDS, {
      download: note.file_name,
    });

  if (signError || !signed) {
    return NextResponse.json({ error: "File unavailable" }, { status: 404 });
  }

  // Count the download only after the file link was created successfully.
  await supabase.rpc("increment_note_download", { p_id: note.id });

  const response = NextResponse.redirect(signed.signedUrl, 302);
  response.headers.set("Cache-Control", "no-store");
  return response;
}