import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CertificateForm from "@/components/admin/certificates/CertificateForm";
import { requireAdmin } from "@/lib/auth";
import { getAdminCertificate } from "@/lib/data/admin-certificates";
import { publicMediaUrl } from "@/lib/storage";

export const metadata: Metadata = {
  title: "Edit certificate (admin)",
  robots: { index: false, follow: false },
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditCertificatePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  const [certificate, query] = await Promise.all([
    getAdminCertificate(supabase, id),
    searchParams,
  ]);
  if (!certificate) notFound();

  const justCreated = query.created === "1";

  return (
    <div>
      <Link
        href="/admin/certificates"
        className="text-sm text-accent hover:underline"
      >
        ← All certificates
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
        Edit certificate
      </h1>
      <p className="mt-2 text-muted">{certificate.title}</p>

      {justCreated && (
        <p role="status" className="mt-4 rounded-xl border border-green-500/40 bg-green-500/10 p-3 text-sm text-green-500">
          Certificate created. You can keep editing below.
        </p>
      )}

      <div className="mt-6">
        <CertificateForm
          mode="edit"
          certificateId={certificate.id}
          initial={{
            title: certificate.title,
            issuer: certificate.issuer,
            issuedDate: certificate.issued_date ?? "",
            description: certificate.description ?? "",
            verificationUrl: certificate.verification_url ?? "",
            isPublished: certificate.is_published,
          }}
          currentImageUrl={publicMediaUrl(certificate.image_path)}
        />
      </div>
    </div>
  );
}