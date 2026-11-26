import type { Metadata } from "next";
import { getSiteInfo } from "@/lib/data/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "How to get in touch.",
};

const linkClass =
  "inline-flex items-center justify-center rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold transition hover:border-accent hover:text-accent";

export default async function ContactPage() {
  const site = await getSiteInfo();

  const links = [
    { label: "LinkedIn", href: site.socials.linkedin },
    { label: "GitHub", href: site.socials.github },
    { label: "YouTube", href: site.socials.youtube },
  ].filter((item) => item.href !== null);

  const hasAnyWay = site.email !== null || links.length > 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Contact</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Interested in working together, or have a question? Get in touch using
        any of these.
      </p>

      {site.email && (
        <section className="mt-8" aria-labelledby="email-heading">
          <h2 id="email-heading" className="text-sm font-semibold uppercase tracking-wider text-accent">
            Email
          </h2>
          <p className="mt-2">
            <a
              href={`mailto:${site.email}`}
              className="text-lg underline decoration-accent underline-offset-4 hover:text-accent"
            >
              {site.email}
            </a>
          </p>
        </section>
      )}

      {links.length > 0 && (
        <section className="mt-8" aria-labelledby="links-heading">
          <h2 id="links-heading" className="text-sm font-semibold uppercase tracking-wider text-accent">
            Find me online
          </h2>
          <ul className="mt-3 flex flex-wrap gap-3">
            {links.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!hasAnyWay && (
        <p className="mt-8 text-muted">Contact details will appear here soon.</p>
      )}
    </div>
  );
}