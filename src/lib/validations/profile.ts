// Shared by the profile form (browser) and the save action (server).

export const MAX_NAME_LENGTH = 100;
export const MAX_HEADLINE_LENGTH = 150;
export const MAX_BIO_LENGTH = 1500;
export const MAX_LOCATION_LENGTH = 100;
export const MAX_SECTION_LENGTH = 3000;

const UUID_PART =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

export type ProfileFields = {
  fullName: string;
  headline: string;
  bio: string;
  location: string;
  aboutIntro: string;
  professionalInterests: string;
  careerObjectives: string;
  technicalBackground: string;
  learningJourney: string;
  futureGoals: string;
};

export type ProfileFieldErrors = Partial<
  Record<keyof ProfileFields | "avatar", string>
>;

export type ProfileSaveInput = ProfileFields & {
  avatarPath: string | null;
  removeAvatar: boolean;
};

export type ProfileSaveResult =
  | { ok: true }
  | { ok: false; error?: string; fieldErrors?: ProfileFieldErrors };

export type CleanedProfile =
  | {
      ok: true;
      data: {
        full_name: string;
        headline: string | null;
        bio: string | null;
        location: string | null;
        about_intro: string | null;
        professional_interests: string | null;
        career_objectives: string | null;
        technical_background: string | null;
        learning_journey: string | null;
        future_goals: string | null;
      };
    }
  | { ok: false; fieldErrors: ProfileFieldErrors };

// Trims and collapses repeated spaces. Anything that is not text becomes "".
function squash(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function plain(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function orNull(value: string): string | null {
  return value === "" ? null : value;
}

export function cleanProfile(input: ProfileFields): CleanedProfile {
  const fullName = squash(input?.fullName);
  const headline = squash(input?.headline);
  const location = squash(input?.location);
  const bio = plain(input?.bio);

  const sections = {
    aboutIntro: plain(input?.aboutIntro),
    professionalInterests: plain(input?.professionalInterests),
    careerObjectives: plain(input?.careerObjectives),
    technicalBackground: plain(input?.technicalBackground),
    learningJourney: plain(input?.learningJourney),
    futureGoals: plain(input?.futureGoals),
  };

  const fieldErrors: ProfileFieldErrors = {};

  if (!fullName) fieldErrors.fullName = "Enter your name.";
  else if (fullName.length > MAX_NAME_LENGTH) {
    fieldErrors.fullName = `Keep your name under ${MAX_NAME_LENGTH} characters.`;
  }

  if (headline.length > MAX_HEADLINE_LENGTH) {
    fieldErrors.headline = `Keep this under ${MAX_HEADLINE_LENGTH} characters.`;
  }
  if (bio.length > MAX_BIO_LENGTH) {
    fieldErrors.bio = `Keep the bio under ${MAX_BIO_LENGTH} characters.`;
  }
  if (location.length > MAX_LOCATION_LENGTH) {
    fieldErrors.location = `Keep this under ${MAX_LOCATION_LENGTH} characters.`;
  }

  for (const [key, value] of Object.entries(sections)) {
    if (value.length > MAX_SECTION_LENGTH) {
      fieldErrors[key as keyof ProfileFields] =
        `Keep this under ${MAX_SECTION_LENGTH} characters.`;
    }
  }

  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };

  return {
    ok: true,
    data: {
      full_name: fullName,
      headline: orNull(headline),
      bio: orNull(bio),
      location: orNull(location),
      about_intro: orNull(sections.aboutIntro),
      professional_interests: orNull(sections.professionalInterests),
      career_objectives: orNull(sections.careerObjectives),
      technical_background: orNull(sections.technicalBackground),
      learning_journey: orNull(sections.learningJourney),
      future_goals: orNull(sections.futureGoals),
    },
  };
}

// Runs in the browser only (uses crypto.randomUUID).
export function avatarStoragePath(extension: string): string {
  return `profile/${crypto.randomUUID()}.${extension}`;
}

// The server accepts only paths in exactly this shape.
export function isValidAvatarPath(path: string): boolean {
  return new RegExp(`^profile/${UUID_PART}\\.(jpg|png|webp)$`, "i").test(path);
}