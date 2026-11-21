// Shared by the certificate form (browser) and the save actions (server).

export const MAX_CERTIFICATES = 100;
export const MAX_CERTIFICATE_TITLE_LENGTH = 150;
export const MAX_CERTIFICATE_ISSUER_LENGTH = 120;
export const MAX_CERTIFICATE_DESCRIPTION_LENGTH = 1000;
export const MAX_CERTIFICATE_URL_LENGTH = 300;

const UUID_PART =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

export type CertificateFields = {
  title: string;
  issuer: string;
  issuedDate: string;
  description: string;
  verificationUrl: string;
  isPublished: boolean;
};

export type CertificateFieldErrors = Partial<
  Record<
    "title" | "issuer" | "issuedDate" | "description" | "verificationUrl" | "image",
    string
  >
>;

export type CertificateSaveInput = CertificateFields & {
  id: string;
  imagePath: string | null;
  removeImage: boolean;
};

export type CertificateSaveResult =
  | { ok: true; id: string }
  | { ok: false; error?: string; fieldErrors?: CertificateFieldErrors };

export const EMPTY_CERTIFICATE_FIELDS: CertificateFields = {
  title: "",
  issuer: "",
  issuedDate: "",
  description: "",
  verificationUrl: "",
  isPublished: false,
};

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// Trims and collapses repeated spaces. Anything that is not text becomes "".
function squash(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function plain(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function cleanUrl(raw: string): { url: string | null; error?: string } {
  if (!raw) return { url: null };
  if (raw.length > MAX_CERTIFICATE_URL_LENGTH) {
    return {
      url: null,
      error: `Keep the link under ${MAX_CERTIFICATE_URL_LENGTH} characters.`,
    };
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { url: null, error: "The link must start with https:// or http://." };
    }
    return { url: parsed.toString() };
  } catch {
    return {
      url: null,
      error: "Enter a full link such as https://example.com/verify/123.",
    };
  }
}

export type CleanedCertificateFields =
  | {
      ok: true;
      data: {
        title: string;
        issuer: string;
        issued_date: string | null;
        description: string | null;
        verification_url: string | null;
        is_published: boolean;
      };
    }
  | { ok: false; fieldErrors: CertificateFieldErrors };

export function cleanCertificateFields(
  input: CertificateFields
): CleanedCertificateFields {
  const title = squash(input?.title);
  const issuer = squash(input?.issuer);
  const issuedDate = plain(input?.issuedDate);
  const description = plain(input?.description);
  const verificationUrl = plain(input?.verificationUrl);

  const fieldErrors: CertificateFieldErrors = {};

  if (!title) fieldErrors.title = "Enter the certificate title.";
  else if (title.length > MAX_CERTIFICATE_TITLE_LENGTH) {
    fieldErrors.title = `Keep the title under ${MAX_CERTIFICATE_TITLE_LENGTH} characters.`;
  }

  if (!issuer) fieldErrors.issuer = "Enter the issuing organization.";
  else if (issuer.length > MAX_CERTIFICATE_ISSUER_LENGTH) {
    fieldErrors.issuer = `Keep this under ${MAX_CERTIFICATE_ISSUER_LENGTH} characters.`;
  }

  if (issuedDate && !isRealDate(issuedDate)) {
    fieldErrors.issuedDate = "Enter a valid date.";
  }

  if (description.length > MAX_CERTIFICATE_DESCRIPTION_LENGTH) {
    fieldErrors.description = `Keep the description under ${MAX_CERTIFICATE_DESCRIPTION_LENGTH} characters.`;
  }

  const url = cleanUrl(verificationUrl);
  if (url.error) fieldErrors.verificationUrl = url.error;

  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };

  return {
    ok: true,
    data: {
      title,
      issuer,
      issued_date: issuedDate === "" ? null : issuedDate,
      description: description === "" ? null : description,
      verification_url: url.url,
      is_published: input?.isPublished === true,
    },
  };
}

// Runs in the browser only (uses crypto.randomUUID).
export function certificateImagePath(
  certificateId: string,
  extension: string
): string {
  return `certificates/${certificateId}/${crypto.randomUUID()}.${extension}`;
}

// The server accepts only paths in exactly this shape for this certificate.
export function isValidCertificateImagePath(
  certificateId: string,
  path: string
): boolean {
  const prefix = `certificates/${certificateId}/`;
  if (!path.startsWith(prefix)) return false;
  const rest = path.slice(prefix.length);
  return new RegExp(`^${UUID_PART}\\.(jpg|png|webp)$`, "i").test(rest);
}