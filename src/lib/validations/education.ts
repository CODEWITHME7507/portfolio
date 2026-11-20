// Shared by the education screen (browser) and the save actions (server).

export const MAX_EDUCATION_ENTRIES = 30;
export const MAX_EDUCATION_INSTITUTION_LENGTH = 120;
export const MAX_EDUCATION_DEGREE_LENGTH = 120;
export const MAX_EDUCATION_FIELD_LENGTH = 120;
export const MAX_EDUCATION_DESCRIPTION_LENGTH = 1000;

export type EducationInput = {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate: string;
  description: string;
  isPublished: boolean;
};

export type EducationFieldErrors = Partial<
  Record<
    | "institution"
    | "degree"
    | "fieldOfStudy"
    | "startDate"
    | "endDate"
    | "description",
    string
  >
>;

export type EducationSaveResult =
  | { ok: true }
  | { ok: false; error?: string; fieldErrors?: EducationFieldErrors };

export type CleanedEducation =
  | {
      ok: true;
      data: {
        institution: string;
        degree: string;
        field_of_study: string | null;
        start_date: string | null;
        end_date: string | null;
        description: string | null;
        is_published: boolean;
      };
    }
  | { ok: false; fieldErrors: EducationFieldErrors };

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

export function cleanEducation(input: EducationInput): CleanedEducation {
  const institution = squash(input?.institution);
  const degree = squash(input?.degree);
  const fieldOfStudy = squash(input?.fieldOfStudy);
  const startDate = plain(input?.startDate);
  const endDate = plain(input?.endDate);
  const description = plain(input?.description);

  const fieldErrors: EducationFieldErrors = {};

  if (!institution) fieldErrors.institution = "Enter the institution.";
  else if (institution.length > MAX_EDUCATION_INSTITUTION_LENGTH) {
    fieldErrors.institution = `Keep this under ${MAX_EDUCATION_INSTITUTION_LENGTH} characters.`;
  }

  if (!degree) fieldErrors.degree = "Enter the degree or course.";
  else if (degree.length > MAX_EDUCATION_DEGREE_LENGTH) {
    fieldErrors.degree = `Keep this under ${MAX_EDUCATION_DEGREE_LENGTH} characters.`;
  }

  if (fieldOfStudy.length > MAX_EDUCATION_FIELD_LENGTH) {
    fieldErrors.fieldOfStudy = `Keep this under ${MAX_EDUCATION_FIELD_LENGTH} characters.`;
  }

  if (startDate && !isRealDate(startDate)) {
    fieldErrors.startDate = "Enter a valid date.";
  }
  if (endDate && !isRealDate(endDate)) {
    fieldErrors.endDate = "Enter a valid date.";
  }
  if (
    !fieldErrors.startDate &&
    !fieldErrors.endDate &&
    startDate &&
    endDate &&
    endDate < startDate
  ) {
    fieldErrors.endDate = "The end date cannot be before the start date.";
  }

  if (description.length > MAX_EDUCATION_DESCRIPTION_LENGTH) {
    fieldErrors.description = `Keep the description under ${MAX_EDUCATION_DESCRIPTION_LENGTH} characters.`;
  }

  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };

  return {
    ok: true,
    data: {
      institution,
      degree,
      field_of_study: fieldOfStudy === "" ? null : fieldOfStudy,
      start_date: startDate === "" ? null : startDate,
      end_date: endDate === "" ? null : endDate,
      description: description === "" ? null : description,
      is_published: input?.isPublished === true,
    },
  };
}