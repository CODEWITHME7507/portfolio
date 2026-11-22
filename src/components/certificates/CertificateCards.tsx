import Image from "next/image";
import { getPublicCertificates } from "@/lib/data/certificates";
import { formatDate } from "@/lib/format";
import { safeHttpUrl } from "@/lib/safe-url";
import { publicMediaUrl } from "@/lib/storage";

export default async function CertificateCards() {
  const certificates = await getPublicCertificates();

  if (certificates.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <p className="font-medium">Certificates will appear here soon.</p>
      </div>
    );
  }

  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {certificates.map((certificate) => {
        const imageUrl = publicMediaUrl(certificate.image_path);
        const verifyUrl = safeHttpUrl(certificate.verification_url);

        return (
          <li key={certificate.id} className="flex">
            <article className="flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-surface">
              {imageUrl && (
                <a
                  href={imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View the ${certificate.title} certificate image full size (opens in a new tab)`}
                  className="relative block aspect-[4/3] bg-surface-2"
                >
                  <Image
                    src={imageUrl}
                    alt={`Certificate: ${certificate.title}, issued by ${certificate.issuer}`}
                    fill
                    unoptimized
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-contain"
                  />
                </a>
              )}

              <div className="flex flex-1 flex-col p-5">
                <h2 className="text-lg font-semibold">{certificate.title}</h2>
                <p className="mt-1 text-sm text-accent">{certificate.issuer}</p>
                {certificate.issued_date && (
                  <p className="mt-1 text-xs text-muted">
                    {formatDate(certificate.issued_date)}
                  </p>
                )}
                {certificate.description && (
                  <p className="mt-3 text-sm text-muted">
                    {certificate.description}
                  </p>
                )}

                {verifyUrl && (
                  <a
                    href={verifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Verify ${certificate.title} (opens in a new tab)`}
                    className="mt-auto inline-flex w-fit items-center justify-center rounded-full border border-border px-4 py-2 text-sm font-semibold transition hover:border-accent hover:text-accent"
                  >
                    Verify
                  </a>
                )}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}