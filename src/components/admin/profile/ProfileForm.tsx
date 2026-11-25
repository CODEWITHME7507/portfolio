"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { saveProfile } from "@/app/admin/(protected)/profile/actions";
import { prepareImageForUpload } from "@/lib/image-resize";
import { createClient } from "@/lib/supabase/client";
import { IMAGE_EXTENSIONS, validateImageFile } from "@/lib/validations/media";
import {
  avatarStoragePath,
  cleanProfile,
  MAX_BIO_LENGTH,
  MAX_HEADLINE_LENGTH,
  MAX_LOCATION_LENGTH,
  MAX_NAME_LENGTH,
  MAX_SECTION_LENGTH,
  type ProfileFieldErrors,
  type ProfileFields,
} from "@/lib/validations/profile";

type Props = {
  initial: ProfileFields;
  currentAvatarUrl: string | null;
};

const AVATAR_MAX_SIDE = 800;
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

const SECTIONS: {
  key: keyof ProfileFields;
  id: string;
  label: string;
  hint: string;
}[] = [
  {
    key: "aboutIntro",
    id: "about-intro",
    label: "Introduction",
    hint: "A few paragraphs about who you are.",
  },
  {
    key: "professionalInterests",
    id: "professional-interests",
    label: "Professional interests",
    hint: "The kinds of work and problems that interest you.",
  },
  {
    key: "careerObjectives",
    id: "career-objectives",
    label: "Career objectives",
    hint: "The role and kind of team you are looking for.",
  },
  {
    key: "technicalBackground",
    id: "technical-background",
    label: "Technical background",
    hint: "The tools and methods you have worked with.",
  },
  {
    key: "learningJourney",
    id: "learning-journey",
    label: "Learning journey",
    hint: "How you got here and what you have studied.",
  },
  {
    key: "futureGoals",
    id: "future-goals",
    label: "Future goals",
    hint: "What you want to learn and build next.",
  },
];

export default function ProfileForm({ initial, currentAvatarUrl }: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<ProfileFields>(initial);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<ProfileFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function change(patch: Partial<ProfileFields>) {
    setValues((current) => ({ ...current, ...patch }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    setFormError(null);

    const chosen = fileRef.current?.files?.[0] ?? null;

    // Check everything here first, so nothing is uploaded needlessly.
    const nextErrors: ProfileFieldErrors = {};
    const cleaned = cleanProfile(values);
    if (!cleaned.ok) Object.assign(nextErrors, cleaned.fieldErrors);

    if (chosen) {
      if (!Object.hasOwn(IMAGE_EXTENSIONS, chosen.type)) {
        nextErrors.avatar = "Use a JPG, PNG or WebP image.";
      } else if (chosen.size > MAX_ORIGINAL_BYTES) {
        nextErrors.avatar = "The file is larger than 15 MB.";
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    let avatarPath: string | null = null;

    if (chosen) {
      setBusy("Preparing photo…");
      const file = await prepareImageForUpload(chosen, AVATAR_MAX_SIDE);
      const problem = validateImageFile(file);
      if (problem) {
        setBusy(null);
        setErrors({ avatar: problem });
        return;
      }

      setBusy("Uploading photo…");
      const path = avatarStoragePath(IMAGE_EXTENSIONS[file.type]);
      const supabase = createClient();
      const { error } = await supabase.storage
        .from("public-media")
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
          cacheControl: "31536000",
        });

      if (error) {
        console.error("Profile photo upload error:", error.message);
        setBusy(null);
        setFormError("The photo upload failed. Please try again.");
        return;
      }
      avatarPath = path;
    }

    setBusy("Saving…");
    const result = await saveProfile({ ...values, avatarPath, removeAvatar });
    setBusy(null);

    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      setFormError(result.error ?? null);
      return;
    }

    if (fileRef.current) fileRef.current.value = "";
    setRemoveAvatar(false);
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
        <legend className="px-2 text-sm font-semibold">Basics</legend>

        <div>
          <p className="text-sm font-medium">Photo</p>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <div className="relative h-24 w-24 overflow-hidden rounded-full border border-border bg-surface-2">
              {currentAvatarUrl && !removeAvatar ? (
                <Image
                  src={currentAvatarUrl}
                  alt="Current profile photo"
                  fill
                  unoptimized
                  sizes="96px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center px-2 text-center text-xs text-muted">
                  No photo
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <label htmlFor="avatar" className="text-sm font-medium">
                {currentAvatarUrl ? "Replace photo (optional)" : "Upload photo (optional)"}
              </label>
              <input
                id="avatar"
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-invalid={errors.avatar ? true : undefined}
                aria-describedby="avatar-hint"
                className="mt-1 block w-full text-sm text-muted file:mr-3 file:rounded-full file:border file:border-border file:bg-background file:px-4 file:py-2 file:text-sm file:font-semibold file:text-foreground"
              />
              <p id="avatar-hint" className="mt-1 text-xs text-muted">
                JPG, PNG or WebP. A square photo of your face works best. Large
                images are shrunk automatically.
              </p>
              <FieldError id="avatar-error" message={errors.avatar} />

              {currentAvatarUrl && (
                <label className="mt-2 flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={removeAvatar}
                    onChange={(event) => setRemoveAvatar(event.target.checked)}
                    className="h-4 w-4"
                  />
                  Remove the current photo
                </label>
              )}
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="full-name" className="text-sm font-medium">
            Your name
          </label>
          <input
            id="full-name"
            type="text"
            value={values.fullName}
            maxLength={MAX_NAME_LENGTH}
            onChange={(event) => change({ fullName: event.target.value })}
            aria-invalid={errors.fullName ? true : undefined}
            aria-describedby={errors.fullName ? "full-name-error" : undefined}
            className={inputClass}
          />
          <FieldError id="full-name-error" message={errors.fullName} />
        </div>

        <div>
          <label htmlFor="headline" className="text-sm font-medium">
            Professional headline
          </label>
          <input
            id="headline"
            type="text"
            value={values.headline}
            maxLength={MAX_HEADLINE_LENGTH}
            onChange={(event) => change({ headline: event.target.value })}
            aria-invalid={errors.headline ? true : undefined}
            aria-describedby="headline-hint headline-error"
            className={inputClass}
          />
          <p id="headline-hint" className="mt-1 text-xs text-muted">
            For example “Data Analyst”. Shown under your name.
          </p>
          <FieldError id="headline-error" message={errors.headline} />
        </div>

        <div>
          <label htmlFor="bio" className="text-sm font-medium">
            Short bio
          </label>
          <textarea
            id="bio"
            rows={4}
            value={values.bio}
            maxLength={MAX_BIO_LENGTH}
            onChange={(event) => change({ bio: event.target.value })}
            aria-invalid={errors.bio ? true : undefined}
            aria-describedby="bio-hint bio-error"
            className={inputClass}
          />
          <p id="bio-hint" className="mt-1 text-xs text-muted">
            Two or three sentences for the home page.
          </p>
          <FieldError id="bio-error" message={errors.bio} />
        </div>

        <div>
          <label htmlFor="location" className="text-sm font-medium">
            Location (optional)
          </label>
          <input
            id="location"
            type="text"
            value={values.location}
            maxLength={MAX_LOCATION_LENGTH}
            onChange={(event) => change({ location: event.target.value })}
            aria-invalid={errors.location ? true : undefined}
            aria-describedby={errors.location ? "location-error" : undefined}
            className={inputClass}
          />
          <FieldError id="location-error" message={errors.location} />
        </div>
      </fieldset>

      <fieldset className="space-y-5 rounded-2xl border border-border bg-surface p-5">
        <legend className="px-2 text-sm font-semibold">About page</legend>
        <p className="text-sm text-muted">
          Each section is optional. Empty sections are left out of the About
          page.
        </p>

        {SECTIONS.map((section) => (
          <div key={section.key}>
            <label htmlFor={section.id} className="text-sm font-medium">
              {section.label}
            </label>
            <textarea
              id={section.id}
              rows={5}
              value={values[section.key]}
              maxLength={MAX_SECTION_LENGTH}
              onChange={(event) => change({ [section.key]: event.target.value })}
              aria-invalid={errors[section.key] ? true : undefined}
              aria-describedby={`${section.id}-hint ${section.id}-error`}
              className={inputClass}
            />
            <p id={`${section.id}-hint`} className="mt-1 text-xs text-muted">
              {section.hint}
            </p>
            <FieldError id={`${section.id}-error`} message={errors[section.key]} />
          </div>
        ))}
      </fieldset>

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? busy : "Save profile"}
      </button>
    </form>
  );
}