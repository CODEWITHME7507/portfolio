import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// TEMPORARY: delete this file before deployment (Phase 11).
export async function GET() {
  const supabase = await createClient();

  const categories = await supabase
    .from("project_categories")
    .select("id, name");

  const messages = await supabase.from("contact_messages").select("id");

  return NextResponse.json({
    envPresent: {
      url: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
      publishableKey: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      ),
      secretKey: Boolean(process.env.SUPABASE_SECRET_KEY),
    },
    projectCategories: {
      status: categories.status,
      rows: categories.data?.length ?? null,
      error: categories.error
        ? { code: categories.error.code, message: categories.error.message }
        : null,
    },
    contactMessagesAsVisitor: {
      status: messages.status,
      rows: messages.data?.length ?? null,
      error: messages.error
        ? { code: messages.error.code, message: messages.error.message }
        : null,
    },
  });
}