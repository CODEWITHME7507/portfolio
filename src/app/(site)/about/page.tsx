import type { Metadata } from "next";
import Image from "next/image";
import EducationList from "@/components/about/EducationList";
import ButtonLink from "@/components/ui/ButtonLink";
import { getPublicEducation } from "@/lib/data/education";
import { getSiteInfo } from "@/lib/data/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "Background, education, professional interests and career goals.",
};

export default async function AboutPage() {
  const [site, education] = await Promise.all([
    getSiteInfo(),
    getPublicEducation(),
  ]);

  const sections = [
    { title: "Introduction", text: site.about.intro },
    { title: "Professional interests", text: site.about.interests },
    { title: "Career objectives", text: site.about.objectives },
    { title: "Technical background", text: site.about.background },
    { title: "Learning journey", text: site.about.journey },
    { title: "Future goals", text: site.about.goals },
  ].filter((section) => section.text !== null);

  const hasContent = sections.length > 0 || education.length > 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">About me</h1>

      <div className="mt-8 flex flex-wrap items-center gap-5">
        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-surface text-3xl font-bold text-accent">
          {site.avatarUrl ? (
            <Image
              src={site.avatarUrl}
              alt={`Photo of ${site.name}`}
              fill
              unoptimized
              sizes="96px"
              className="object-cover"
            />
          ) : (
            site.initials
          )}
        </div>
        <div>
          <p className="text-xl font-semibold">{site.name}</p>
          <p className="mt-1 text-accent">{site.role}</p>
          {site.location && (
            <p className="mt-1 text-sm text-muted">{site.location}</p>
          )}
        </div>
      </div>

      <p className="mt-6 max-w-2xl text-lg leading-relaxed">{site.bio}</p>

      {sections.map((section) => (
        <section key={section.title} className="mt-10">
          <h2 className="text-xl font-semibold">{section.title}</h2>
          <p className="mt-3 whitespace-pre-line leading-relaxed text-muted">
            {section.text}
          </p>
        </section>
      ))}

      <EducationList entries={education} />

      {!hasContent && (
        <p className="mt-10 text-muted">More about me is coming soon.</p>
      )}

      <div className="mt-12 flex flex-wrap gap-3">
        <ButtonLink href="/projects">See my projects</ButtonLink>
        <ButtonLink href="/skills" variant="secondary">
          View my skills
        </ButtonLink>
      </div>
    </div>
  );
}