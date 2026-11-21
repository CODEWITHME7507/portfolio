import type { SupabaseClient } from "@supabase/supabase-js";

export type AdminCertificateRow = {
  id: string;
  title: string;
  issuer: string;
  issued_date: string | null;
  image_path: string | null;
  is_published: boolean;
};

export type AdminCertificateDetail = AdminCertificateRow & {
  description: string | null;
  verification_url: string | null;
};

// Admin view: includes unpublished certificates. Newest first.
export async function getAdminCertificates(
  supabase: SupabaseClient
): Promise<AdminCertificateRow[]> {
  const { data, error } = await supabase
    .from("certifications")
    .select("id, title, issuer, issued_date, image_path, is_published")
    .order("issued_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) throw new Error(`Could not load certificates: ${error.message}`);
  return (data ?? []) as AdminCertificateRow[];
}

export async function getAdminCertificate(
  supabase: SupabaseClient,
  id: string
): Promise<AdminCertificateDetail | null> {
  const { data, error } = await supabase
    .from("certifications")
    .select(
      "id, title, issuer, issued_date, image_path, is_published, description, verification_url"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Could not load the certificate: ${error.message}`);
  return (data as AdminCertificateDetail | null) ?? null;
}