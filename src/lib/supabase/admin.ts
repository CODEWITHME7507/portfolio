import "server-only";
import { createClient } from "@supabase/supabase-js";

// Uses the SECRET key and bypasses Row Level Security.
// Only import this in server code (route handlers, server actions).
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}