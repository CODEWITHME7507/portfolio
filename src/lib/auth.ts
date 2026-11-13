import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Call this at the top of EVERY admin page and EVERY admin server action.
export async function requireAdmin() {
  // Forces this check to run per request, never at build/prerender time.
  await connection();

  const supabase = await createClient();

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/admin/login");

  // Asks the database (the is_admin() function from schema.sql)
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) redirect("/admin/login?error=not-admin");

  return {
    supabase,
    userId: claims.sub,
    email: claims.email as string | undefined,
  };
}