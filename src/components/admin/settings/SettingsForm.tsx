"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveSettings } from "@/app/admin/(protected)/settings/actions";
import {
  MAX_DIALOGUES,
  MAX_EMAIL_LENGTH,
  MAX_HERO_HEADLINE_LENGTH,
  MAX_LINK_LENGTH,
  MAX_SITE_DESCRIPTION_LENGTH,
  MAX_SITE_TITLE_LENGTH,
  MAX_WELCOME_MESSAGE_LENGTH,
  cleanSettings,
  type SettingsFieldErrors,
  type SettingsInput,
} from "@/lib/validations/settings";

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

function Hint({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} className="mt-1 text-xs text-muted">
      {children}
    </p>
  );
}

export default function SettingsForm({ initial }: { initial: SettingsInput }) {
  const router = useRouter();
  const [values, setValues] = useState<SettingsInput>(initial);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<SettingsFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function change(patch: Partial<SettingsInput>) {
    setValues((current) => ({ ...current, ...patch }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    setFormError(null);

    // Check here first for instant feedback. The server checks again.
    const cleaned = cleanSettings(values);
    if (!cleaned.ok) {
      setErrors(cleaned.fieldErrors);
      return;
    }
    setErrors({});

    setBusy(true);
    const result = await saveSettings(values);
    setBusy(false);

    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      setFormError(result.error ?? null);
      return;
    }

    setSaved(true);
    router.refresh();
  }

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
        <legend className="px-2 text-sm font-semibold">Site</legend>

        <div>
          <label htmlFor="site-title" className="text-sm font-medium">
            Site title
          </label>
          <input
            id="site-title"
            type="text"
            value={values.siteTitle}
            maxLength={MAX_SITE_TITLE_LENGTH}
            onChange={(event) => change({ siteTitle: event.target.value })}
            aria-invalid={errors.siteTitle ? true : undefined}
            aria-describedby={errors.siteTitle ? "site-title-error" : undefined}
            className={inputClass}
          />
          <FieldError id="site-title-error" message={errors.siteTitle} />
        </div>

        <div>
          <label htmlFor="site-description" className="text-sm font-medium">
            Site description
          </label>
          <textarea
            id="site-description"
            rows={3}
            value={values.siteDescription}
            maxLength={MAX_SITE_DESCRIPTION_LENGTH}
            onChange={(event) => change({ siteDescription: event.target.value })}
            aria-invalid={errors.siteDescription ? true : undefined}
            aria-describedby="site-description-hint site-description-error"
            className={inputClass}
          />
          <Hint id="site-description-hint">
            One or two sentences. Search engines show this under your site name.
          </Hint>
          <FieldError id="site-description-error" message={errors.siteDescription} />
        </div>

        <div>
          <label htmlFor="hero-headline" className="text-sm font-medium">
            Home page tagline
          </label>
          <input
            id="hero-headline"
            type="text"
            value={values.heroHeadline}
            maxLength={MAX_HERO_HEADLINE_LENGTH}
            onChange={(event) => change({ heroHeadline: event.target.value })}
            aria-invalid={errors.heroHeadline ? true : undefined}
            aria-describedby="hero-headline-hint hero-headline-error"
            className={inputClass}
          />
          <Hint id="hero-headline-hint">
            The line under your name on the home page, for example “Turning raw
            data into clear business decisions”.
          </Hint>
          <FieldError id="hero-headline-error" message={errors.heroHeadline} />
        </div>
      </fieldset>

      <fieldset className="space-y-5 rounded-2xl border border-border bg-surface p-5">
        <legend className="px-2 text-sm font-semibold">Links and contact</legend>

        <div>
          <label htmlFor="github-url" className="text-sm font-medium">
            GitHub link
          </label>
          <input
            id="github-url"
            type="text"
            inputMode="url"
            value={values.githubUrl}
            maxLength={MAX_LINK_LENGTH}
            placeholder="https://github.com/your-name"
            onChange={(event) => change({ githubUrl: event.target.value })}
            aria-invalid={errors.githubUrl ? true : undefined}
            aria-describedby={errors.githubUrl ? "github-url-error" : undefined}
            className={inputClass}
          />
          <FieldError id="github-url-error" message={errors.githubUrl} />
        </div>

        <div>
          <label htmlFor="linkedin-url" className="text-sm font-medium">
            LinkedIn link
          </label>
          <input
            id="linkedin-url"
            type="text"
            inputMode="url"
            value={values.linkedinUrl}
            maxLength={MAX_LINK_LENGTH}
            placeholder="https://www.linkedin.com/in/your-name"
            onChange={(event) => change({ linkedinUrl: event.target.value })}
            aria-invalid={errors.linkedinUrl ? true : undefined}
            aria-describedby={errors.linkedinUrl ? "linkedin-url-error" : undefined}
            className={inputClass}
          />
          <FieldError id="linkedin-url-error" message={errors.linkedinUrl} />
        </div>

        <div>
          <label htmlFor="youtube-url" className="text-sm font-medium">
            YouTube channel link
          </label>
          <input
            id="youtube-url"
            type="text"
            inputMode="url"
            value={values.youtubeUrl}
            maxLength={MAX_LINK_LENGTH}
            placeholder="https://www.youtube.com/@your-channel"
            onChange={(event) => change({ youtubeUrl: event.target.value })}
            aria-invalid={errors.youtubeUrl ? true : undefined}
            aria-describedby={errors.youtubeUrl ? "youtube-url-error" : undefined}
            className={inputClass}
          />
          <FieldError id="youtube-url-error" message={errors.youtubeUrl} />
        </div>

        <div>
          <label htmlFor="contact-email" className="text-sm font-medium">
            Public contact email (optional)
          </label>
          <input
            id="contact-email"
            type="email"
            value={values.contactEmail}
            maxLength={MAX_EMAIL_LENGTH}
            onChange={(event) => change({ contactEmail: event.target.value })}
            aria-invalid={errors.contactEmail ? true : undefined}
            aria-describedby="contact-email-hint contact-email-error"
            className={inputClass}
          />
          <Hint id="contact-email-hint">
            Shown publicly on the website. Leave it empty if you only want people
            to use the contact form. The address that receives form messages is
            set separately, privately, when we build the contact form.
          </Hint>
          <FieldError id="contact-email-error" message={errors.contactEmail} />
        </div>
      </fieldset>

      <fieldset className="space-y-5 rounded-2xl border border-border bg-surface p-5">
        <legend className="px-2 text-sm font-semibold">Welcome character</legend>

        <div>
          <label htmlFor="welcome-message" className="text-sm font-medium">
            Welcome message
          </label>
          <input
            id="welcome-message"
            type="text"
            value={values.welcomeMessage}
            maxLength={MAX_WELCOME_MESSAGE_LENGTH}
            onChange={(event) => change({ welcomeMessage: event.target.value })}
            aria-invalid={errors.welcomeMessage ? true : undefined}
            aria-describedby="welcome-message-hint welcome-message-error"
            className={inputClass}
          />
          <Hint id="welcome-message-hint">
            The first thing the character says when the site opens.
          </Hint>
          <FieldError id="welcome-message-error" message={errors.welcomeMessage} />
        </div>

        <div>
          <label htmlFor="dialogues" className="text-sm font-medium">
            Other things it says
          </label>
          <textarea
            id="dialogues"
            rows={5}
            value={values.dialogues}
            onChange={(event) => change({ dialogues: event.target.value })}
            aria-invalid={errors.dialogues ? true : undefined}
            aria-describedby="dialogues-hint dialogues-error"
            className={inputClass}
          />
          <Hint id="dialogues-hint">
            One message per line, up to {MAX_DIALOGUES} lines. Shown when a
            visitor clicks the character.
          </Hint>
          <FieldError id="dialogues-error" message={errors.dialogues} />
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={busy}
        className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
      >
        {busy ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}