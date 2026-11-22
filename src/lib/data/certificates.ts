import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export type PublicCertificate = {
  id: string;
  title: string;
  issuer: string;
  issued_date: string | null;
  description: string | null;
  image_path: string | null;
  verification_url: string | null;
};

// Published certificates only (Row Level Security enforces it), newest first.
// The result is cached for a few hours. The admin screen refreshes it
// immediately whenever a certificate changes.
export async function getPublicCertificates(): Promise<PublicCertificate[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("certificates");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("certifications")
    .select(
      "id, title, issuer, issued_date, description, image_path, verification_url"
    )
    .eq("is_published", true)
    .order("issued_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Could not load certificates: ${error.message}`);
  return (data ?? []) as PublicCertificate[];
}