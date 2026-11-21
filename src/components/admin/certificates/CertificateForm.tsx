"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  createCertificate,
  updateCertificate,
} from "@/app/admin/(protected)/certificates/actions";
import { prepareImageForUpload } from "@/lib/image-resize";
import { createClient } from "@/lib/supabase/client";
import {
  certificateImagePath,
  cleanCertificateFields,
  MAX_CERTIFICATE_DESCRIPTION_LENGTH,
  MAX_CERTIFICATE_ISSUER_LENGTH,
  MAX_CERTIFICATE_TITLE_LENGTH,
  MAX_CERTIFICATE_URL_LENGTH,
  type CertificateFieldErrors,
  type CertificateFields,
} from "@/lib/validations/certificate";
import { IMAGE_EXTENSIONS, validateImageFile } from "@/lib/validations/media";

type Props = {
  mode: "create" | "edit";
  certificateId?: string;
  initial: CertificateFields;
  currentImageUrl?: string | null;
};

const IMAGE_MAX_SIDE = 1600;
const MAX_ORIGINAL_BYTES = 15 * 1024 * 1024; // large originals are fine; they get shrunk

const inputClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-sm text-red-500">
      {message}
    </p>
  );
}

export default function CertificateForm({
  mode,
  certificateId,
  initial,
  currentImageUrl,
}: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(initial.title);
  const [issuer, setIssuer] = useState(initial.issuer);
  const [issuedDate, setIssuedDate] = useState(initial.issuedDate);
  const [description, setDescription] = useState(initial.description);
  const [verificationUrl, setVerificationUrl] = useState(initial.verificationUrl);
  const [isPublished, setIsPublished] = useState(initial.isPublished);
  const [removeImage, setRemoveImage] = useState(false);

  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<CertificateFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    setFormError(null);

    const fields: CertificateFields = {
      title,
      issuer,
      issuedDate,
      description,
      verificationUrl,
      isPublished,
    };
    const chosen = fileRef.current?.files?.[0] ?? null;

    // Check everything here first, so nothing is uploaded needlessly.
    const nextErrors: CertificateFieldErrors = {};
    const cleaned = cleanCertificateFields(fields);
    if (!cleaned.ok) Object.assign(nextErrors, cleaned.fieldErrors);

    if (chosen) {
      if (!Object.hasOwn(IMAGE_EXTENSIONS, chosen.type)) {
        nextErrors.image = "Use a JPG, PNG or WebP image.";
      } else if (chosen.size > MAX_ORIGINAL_BYTES) {
        nextErrors.image = "The file is larger than 15 MB.";
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    // A new certificate gets its ID here, so its image can be stored in its own folder.
    const id = mode === "edit" && certificateId ? certificateId : crypto.randomUUID();
    let imagePath: string | null = null;

    if (chosen) {
      setBusy("Preparing image…");
      const file = await prepareImageForUpload(chosen, IMAGE_MAX_SIDE);
      const problem = validateImageFile(file);
      if (problem) {
        setBusy(null);
        setErrors({ image: problem });
        return;
      }

      setBusy("Uploading image…");
      const path = certificateImagePath(id, IMAGE_EXTENSIONS[file.type]);
      const supabase = createClient();
      const { error } = await supabase.storage
        .from("public-media")
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
          cacheControl: "31536000",
        });

      if (error) {
        console.error("Certificate image upload error:", error.message);
        setBusy(null);
        setFormError("The image upload failed. Please try again.");
        return;
      }
      imagePath = path;
    }

    setBusy("Saving…");
    const input = { id, ...fields, imagePath, removeImage: mode === "edit" && removeImage };
    const result =
      mode === "create"
        ? await createCertificate(input)
        : await updateCertificate(input);
    setBusy(null);

    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      setFormError(result.error ?? null);
      return;
    }

    if (mode === "create") {
      router.push(`/admin/certificates/${result.id}?created=1`);
      return;
    }

    if (fileRef.current) fileRef.current.value = "";
    setRemoveImage(false);
    setSaved(true);
    router.refresh();
  }

  const pending = busy !== null;

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {formError && (
        <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-500">
          {formError}
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-xl border border-green-500/40 bg-green-500/10 p-3 text-sm text-green-500">
          Saved.
        </p>
      )}
      {Object.keys(errors).length > 0 && (
        <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-500">
          Please fix the highlighted fields below.
        </p>
      )}

      <fieldset className="space-y-5 rounded-2xl border border-border bg-surface p-5">
        <legend className="px-2 text-sm font-semibold">Certificate</legend>

        <div>
          <label htmlFor="title" className="text-sm font-medium">
            Title
          </label>
          <input
            id="title"
            type="text"
            value={title}
            maxLength={MAX_CERTIFICATE_TITLE_LENGTH}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? "title-error" : undefined}
            className={inputClass}
          />
          <FieldError id="title-error" message={errors.title} />
        </div>

        <div>
          <label htmlFor="issuer" className="text-sm font-medium">
            Issuing organization
          </label>
          <input
            id="issuer"
            type="text"
            value={issuer}
            maxLength={MAX_CERTIFICATE_ISSUER_LENGTH}
            onChange={(event) => setIssuer(event.target.value)}
            aria-invalid={errors.issuer ? true : undefined}
            aria-describedby={errors.issuer ? "issuer-error" : undefined}
            className={inputClass}
          />
          <FieldError id="issuer-error" message={errors.issuer} />
        </div>

        <div>
          <label htmlFor="issued-date" className="text-sm font-medium">
            Date (optional)
          </label>
          <input
            id="issued-date"
            type="date"
            value={issuedDate}
            onChange={(event) => setIssuedDate(event.target.value)}
            aria-invalid={errors.issuedDate ? true : undefined}
            aria-describedby={errors.issuedDate ? "issued-date-error" : undefined}
            className={inputClass}
          />
          <FieldError id="issued-date-error" message={errors.issuedDate} />
        </div>

        <div>
          <label htmlFor="description" className="text-sm font-medium">
            Description (optional)
          </label>
          <textarea
            id="description"
            rows={3}
            value={description}
            maxLength={MAX_CERTIFICATE_DESCRIPTION_LENGTH}
            onChange={(event) => setDescription(event.target.value)}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? "description-error" : undefined}
            className={inputClass}
          />
          <FieldError id="description-error" message={errors.description} />
        </div>

        <div>
          <label htmlFor="verification-url" className="text-sm font-medium">
            Verification link (optional)
          </label>
          <input
            id="verification-url"
            type="text"
            inputMode="url"
            value={verificationUrl}
            maxLength={MAX_CERTIFICATE_URL_LENGTH}
            placeholder="https://example.com/verify/123"
            onChange={(event) => setVerificationUrl(event.target.value)}
            aria-invalid={errors.verificationUrl ? true : undefined}
            aria-describedby="verification-url-hint verification-url-error"
            className={inputClass}
          />
          <p id="verification-url-hint" className="mt-1 text-xs text-muted">
            A page where anyone can check that the certificate is real.
          </p>
          <FieldError id="verification-url-error" message={errors.verificationUrl} />
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <legend className="px-2 text-sm font-semibold">Image</legend>

        {mode === "edit" && currentImageUrl && (
          <div>
            <p className="text-sm font-medium">Current image</p>
            <div className="relative mt-2 aspect-[4/3] w-full max-w-xs overflow-hidden rounded-xl border border-border bg-surface-2">
              <Image
                src={currentImageUrl}
                alt="Current certificate image"
                fill
                unoptimized
                sizes="320px"
                className="object-contain"
              />
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={removeImage}
                onChange={(event) => setRemoveImage(event.target.checked)}
                className="h-4 w-4"
              />
              Remove the current image
            </label>
          </div>
        )}

        <div>
          <label htmlFor="image" className="text-sm font-medium">
            {mode === "edit" && currentImageUrl
              ? "Replace image (optional)"
              : "Certificate image (optional)"}
          </label>
          <input
            id="image"
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-invalid={errors.image ? true : undefined}
            aria-describedby="image-hint"
            className="mt-1 block w-full text-sm text-muted file:mr-3 file:rounded-full file:border file:border-border file:bg-background file:px-4 file:py-2 file:text-sm file:font-semibold file:text-foreground"
          />
          <p id="image-hint" className="mt-1 text-xs text-muted">
            JPG, PNG or WebP. Large images are shrunk automatically.
          </p>
          <FieldError id="image-error" message={errors.image} />
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <legend className="px-2 text-sm font-semibold">Visibility</legend>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(event) => setIsPublished(event.target.checked)}
            className="mt-0.5 h-4 w-4"
          />
          <span>
            <span className="font-medium">Published</span>
            <span className="block text-muted">
              Visitors can see it. Leave unticked to keep it as a draft.
            </span>
          </span>
        </label>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {pending ? busy : mode === "create" ? "Create certificate" : "Save changes"}
        </button>
        <Link
          href="/admin/certificates"
          className="rounded-full border border-border px-5 py-2.5 text-sm text-muted transition hover:text-foreground"
        >
          Back to certificates
        </Link>
      </div>
    </form>
  );
}