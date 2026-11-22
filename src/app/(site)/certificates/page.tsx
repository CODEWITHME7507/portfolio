import type { Metadata } from "next";
import CertificateCards from "@/components/certificates/CertificateCards";

export const metadata: Metadata = {
  title: "Certificates",
  description:
    "Certificates and courses completed, with the issuing organization, date and a link to verify each one.",
};

export default function CertificatesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        Certificates
      </h1>
      <p className="mt-3 max-w-2xl text-muted">
        Courses and certifications I have completed. Where the issuer offers it,
        each one has a link so you can verify it yourself.
      </p>

      <div className="mt-8">
        <CertificateCards />
      </div>
    </div>
  );
}