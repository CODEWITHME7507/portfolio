import type { Metadata } from "next";
import Link from "next/link";
import CertificateForm from "@/components/admin/certificates/CertificateForm";
import { requireAdmin } from "@/lib/auth";
import { EMPTY_CERTIFICATE_FIELDS } from "@/lib/validations/certificate";

export const metadata: Metadata = {
  title: "New certificate (admin)",
  robots: { index: false, follow: false },
};

export default async function NewCertificatePage() {
  await requireAdmin();

  return (
    <div>
      <Link
        href="/admin/certificates"
        className="text-sm text-accent hover:underline"
      >
        ← All certificates
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
        New certificate
      </h1>
      <p className="mt-2 text-muted">
        Add a certificate with its issuing organization, date, an optional image
        and a link where it can be verified.
      </p>

      <div className="mt-6">
        <CertificateForm mode="create" initial={EMPTY_CERTIFICATE_FIELDS} />
      </div>
    </div>
  );
}