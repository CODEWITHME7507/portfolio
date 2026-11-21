import type { Metadata } from "next";
import Link from "next/link";
import CertificatesTable from "@/components/admin/certificates/CertificatesTable";
import { requireAdmin } from "@/lib/auth";
import { getAdminCertificates } from "@/lib/data/admin-certificates";

export const metadata: Metadata = {
  title: "Certificates (admin)",
  robots: { index: false, follow: false },
};

export default async function AdminCertificatesPage() {
  const { supabase } = await requireAdmin();
  const certificates = await getAdminCertificates(supabase);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Certificates
          </h1>
          <p className="mt-2 text-muted">
            Every certificate, including drafts that visitors cannot see. Newest
            first.
          </p>
        </div>
        <Link
          href="/admin/certificates/new"
          className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
        >
          New certificate
        </Link>
      </div>

      <div className="mt-6">
        {certificates.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="font-medium">No certificates yet.</p>
          </div>
        ) : (
          <CertificatesTable certificates={certificates} />
        )}
      </div>
    </div>
  );
}