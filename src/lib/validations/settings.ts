// Shared by the settings form (browser) and the save action (server).

export const MAX_SITE_TITLE_LENGTH = 80;
export const MAX_SITE_DESCRIPTION_LENGTH = 300;
export const MAX_HERO_HEADLINE_LENGTH = 150;
export const MAX_LINK_LENGTH = 300;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_WELCOME_MESSAGE_LENGTH = 120;
export const MAX_DIALOGUES = 6;
export const MAX_DIALOGUE_LENGTH = 120;

export type SettingsInput = {
  siteTitle: string;
  siteDescription: string;
  heroHeadline: string;
  githubUrl: string;
  linkedinUrl: string;
  youtubeUrl: string;
  contactEmail: string;
  welcomeMessage: string;
  dialogues: string; // one line per message
};

export type SettingsFieldErrors = Partial<Record<keyof SettingsInput, string>>;

export type SettingsSaveResult =
  | { ok: true }
  | { ok: false; error?: string; fieldErrors?: SettingsFieldErrors };

export type CleanedSettings =
  | {
      ok: true;
      data: {
        site_title: string;
        site_description: string;
        hero_headline: string | null;
        github_url: string | null;
        linkedin_url: string | null;
        youtube_url: string | null;
        contact_email: string | null;
        welcome_message: string;
        character_dialogues: string[];
      };
    }
  | { ok: false; fieldErrors: SettingsFieldErrors };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Trims and collapses repeated spaces. Anything that is not text becomes "".
function squash(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function plain(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function cleanLink(raw: string): { url: string | null; error?: string } {
  if (!raw) return { url: null };
  if (raw.length > MAX_LINK_LENGTH) {
    return { url: null, error: `Keep the link under ${MAX_LINK_LENGTH} characters.` };
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { url: null, error: "The link must start with https:// or http://." };
    }
    return { url: parsed.toString() };
  } catch {
    return { url: null, error: "Enter a full link that starts with https://." };
  }
}

export function cleanSettings(input: SettingsInput): CleanedSettings {
  const siteTitle = squash(input?.siteTitle);
  const siteDescription = plain(input?.siteDescription);
  const heroHeadline = squash(input?.heroHeadline);
  const contactEmail = plain(input?.contactEmail);
  const welcomeMessage = squash(input?.welcomeMessage);
  const dialoguesRaw = typeof input?.dialogues === "string" ? input.dialogues : "";

  const fieldErrors: SettingsFieldErrors = {};

  if (!siteTitle) fieldErrors.siteTitle = "Enter a site title.";
  else if (siteTitle.length > MAX_SITE_TITLE_LENGTH) {
    fieldErrors.siteTitle = `Keep the title under ${MAX_SITE_TITLE_LENGTH} characters.`;
  }

  if (siteDescription.length > MAX_SITE_DESCRIPTION_LENGTH) {
    fieldErrors.siteDescription = `Keep the description under ${MAX_SITE_DESCRIPTION_LENGTH} characters.`;
  }

  if (heroHeadline.length > MAX_HERO_HEADLINE_LENGTH) {
    fieldErrors.heroHeadline = `Keep this under ${MAX_HERO_HEADLINE_LENGTH} characters.`;
  }

  const github = cleanLink(plain(input?.githubUrl));
  if (github.error) fieldErrors.githubUrl = github.error;
  const linkedin = cleanLink(plain(input?.linkedinUrl));
  if (linkedin.error) fieldErrors.linkedinUrl = linkedin.error;
  const youtube = cleanLink(plain(input?.youtubeUrl));
  if (youtube.error) fieldErrors.youtubeUrl = youtube.error;

  if (contactEmail) {
    if (contactEmail.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(contactEmail)) {
      fieldErrors.contactEmail = "Enter a valid email address.";
    }
  }

  if (!welcomeMessage) fieldErrors.welcomeMessage = "Enter a welcome message.";
  else if (welcomeMessage.length > MAX_WELCOME_MESSAGE_LENGTH) {
    fieldErrors.welcomeMessage = `Keep the message under ${MAX_WELCOME_MESSAGE_LENGTH} characters.`;
  }

  const dialogues = dialoguesRaw
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\s+/g, " "))
    .filter((line) => line !== "");

  if (dialogues.length > MAX_DIALOGUES) {
    fieldErrors.dialogues = `Use at most ${MAX_DIALOGUES} lines.`;
  } else if (dialogues.some((line) => line.length > MAX_DIALOGUE_LENGTH)) {
    fieldErrors.dialogues = `Keep each line under ${MAX_DIALOGUE_LENGTH} characters.`;
  }

  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };

  return {
    ok: true,
    data: {
      site_title: siteTitle,
      site_description: siteDescription,
      hero_headline: heroHeadline === "" ? null : heroHeadline,
      github_url: github.url,
      linkedin_url: linkedin.url,
      youtube_url: youtube.url,
      contact_email: contactEmail === "" ? null : contactEmail,
      welcome_message: welcomeMessage,
      character_dialogues: dialogues,
    },
  };
}