import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

const bodySchema = z.object({ slug: z.string().min(1).max(200) });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const supabase = createAdminClient();

  const { data: video } = await supabase
    .from("videos")
    .select("id")
    .eq("slug", parsed.data.slug)
    .eq("is_published", true)
    .maybeSingle();

  if (!video) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  const { error } = await supabase.rpc("increment_video_view", {
    p_id: video.id,
  });
  if (error) {
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}