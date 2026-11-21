import Link from "next/link";
import {
  deleteCertificate,
  setCertificatePublished,
} from "@/app/admin/(protected)/certificates/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import type { AdminCertificateRow } from "@/lib/data/admin-certificates";
import { formatDate } from "@/lib/format";

export default function CertificatesTable({
  certificates,
}: {
  certificates: AdminCertificateRow[];
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full min-w-[48rem] text-left text-sm">
        <thead className="text-xs uppercase tracking-wider text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Certificate</th>
            <th scope="col" className="px-4 py-3 font-semibold">Date</th>
            <th scope="col" className="px-4 py-3 font-semibold">Image</th>
            <th scope="col" className="px-4 py-3 font-semibold">Status</th>
            <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {certificates.map((certificate) => (
            <tr key={certificate.id} className="border-t border-border align-top">
              <td className="px-4 py-3">
                <p className="font-medium">{certificate.title}</p>
                <p className="text-xs text-muted">{certificate.issuer}</p>
              </td>
              <td className="px-4 py-3 text-muted">
                {certificate.issued_date ? formatDate(certificate.issued_date) : "—"}
              </td>
              <td className="px-4 py-3 text-muted">
                {certificate.image_path ? "Yes" : "—"}
              </td>
              <td className="px-4 py-3">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    certificate.is_published
                      ? "bg-green-500/15 text-green-500"
                      : "bg-surface-2 text-muted"
                  }`}
                >
                  {certificate.is_published ? "Published" : "Draft"}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/certificates/${certificate.id}`}
                    className="rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
                  >
                    Edit
                  </Link>
                  <form
                    action={setCertificatePublished.bind(
                      null,
                      certificate.id,
                      !certificate.is_published
                    )}
                  >
                    <button
                      type="submit"
                      className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition hover:border-accent hover:text-accent"
                    >
                      {certificate.is_published ? "Unpublish" : "Publish"}
                    </button>
                  </form>
                  <DeleteButton
                    action={deleteCertificate.bind(null, certificate.id)}
                    confirmMessage={`Delete “${certificate.title}” permanently? Its image will be deleted too. This cannot be undone.`}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}