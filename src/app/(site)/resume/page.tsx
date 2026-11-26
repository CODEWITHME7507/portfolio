import type { Metadata } from "next";
import Link from "next/link";
import EducationList from "@/components/about/EducationList";
import { getPublicCertificates } from "@/lib/data/certificates";
import { getPublicEducation } from "@/lib/data/education";
import { getResumeProjects } from "@/lib/data/resume";
import { getSiteInfo } from "@/lib/data/site";
import { getPublicSkillGroups } from "@/lib/data/skills";
import { formatMonthYear } from "@/lib/format-month";

export const metadata: Metadata = {
  title: "Resume",
  description:
    "Online resume: summary, skills, education, projects and certificates, with a PDF download.",
};

export default async function ResumePage() {
  const [site, skillGroups, education, projects, certificates] =
    await Promise.all([
      getSiteInfo(),
      getPublicSkillGroups(),
      getPublicEducation(),
      getResumeProjects(),
      getPublicCertificates(),
    ]);

  const contactBits = [
    site.location,
    site.email,
  ].filter((value): value is string => Boolean(value));

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {site.name}
          </h1>
          <p className="mt-1 text-lg text-accent">{site.role}</p>
          {contactBits.length > 0 && (
            <p className="mt-2 text-sm text-muted">{contactBits.join(" · ")}</p>
          )}
        </div>

        {/* Put your resume file in the project's "public" folder as resume.pdf */}
        <a
          href="/resume.pdf"
          download
          className="inline-flex items-center justify-center rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition hover:brightness-110"
        >
          Download PDF
        </a>
      </div>

      <section className="mt-10" aria-labelledby="summary-heading">
        <h2 id="summary-heading" className="text-xl font-semibold">
          Professional summary
        </h2>
        <p className="mt-3 whitespace-pre-line leading-relaxed text-muted">
          {site.bio}
        </p>
      </section>

      {skillGroups.length > 0 && (
        <section className="mt-10" aria-labelledby="skills-heading">
          <h2 id="skills-heading" className="text-xl font-semibold">
            Technical skills
          </h2>
          <ul className="mt-4 space-y-2">
            {skillGroups.map((group) => (
              <li key={group.category} className="text-sm">
                <span className="font-medium">{group.category}: </span>
                <span className="text-muted">
                  {group.skills.map((skill) => skill.name).join(", ")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <EducationList entries={education} />

      {projects.length > 0 && (
        <section className="mt-10" aria-labelledby="projects-heading">
          <h2 id="projects-heading" className="text-xl font-semibold">
            Projects
          </h2>
          <ul className="mt-4 space-y-4">
            {projects.map((project) => (
              <li
                key={project.id}
                className="rounded-xl border border-border bg-surface p-5"
              >
                <p className="font-medium">
                  <Link
                    href={`/projects/${project.slug}`}
                    className="hover:text-accent hover:underline"
                  >
                    {project.title}
                  </Link>
                </p>
                <p className="mt-2 text-sm text-muted">{project.description}</p>
                {project.tools.length > 0 && (
                  <p className="mt-2 text-xs text-muted">
                    Tools: {project.tools.join(", ")}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm">
            <Link href="/projects" className="text-accent hover:underline">
              See all projects →
            </Link>
          </p>
        </section>
      )}

      {certificates.length > 0 && (
        <section className="mt-10" aria-labelledby="certificates-heading">
          <h2 id="certificates-heading" className="text-xl font-semibold">
            Certificates
          </h2>
          <ul className="mt-4 space-y-2 text-sm">
            {certificates.map((certificate) => (
              <li key={certificate.id}>
                <span className="font-medium">{certificate.title}</span>
                <span className="text-muted">
                  {" "}
                  · {certificate.issuer}
                  {certificate.issued_date
                    ? ` · ${formatMonthYear(certificate.issued_date)}`
                    : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}