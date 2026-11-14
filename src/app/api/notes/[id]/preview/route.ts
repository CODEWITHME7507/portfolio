import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const LINK_LIFETIME_SECONDS = 60;

// Preview is supported for PDF files only (browsers can show them inline).
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const supabase = createAdminClient();

  const { data: note, error } = await supabase
    .from("notes")
    .select("id, file_path, file_type")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();

  if (error || !note || note.file_type !== "pdf") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // No "download" option, so the browser shows the PDF instead of saving it.
  const { data: signed, error: signError } = await supabase.storage
    .from("resources")
    .createSignedUrl(note.file_path, LINK_LIFETIME_SECONDS);

  if (signError || !signed) {
    return NextResponse.json({ error: "File unavailable" }, { status: 404 });
  }

  const response = NextResponse.redirect(signed.signedUrl, 302);
  response.headers.set("Cache-Control", "no-store");
  return response;
}