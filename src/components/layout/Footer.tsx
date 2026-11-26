import Link from "next/link";
import { getSiteInfo } from "@/lib/data/site";
import { footerLinks, siteConfig } from "@/lib/site";

export default async function Footer() {
  const site = await getSiteInfo();

  // Only links that have been filled in are shown, so there are no dead links.
  const socials = [
    { label: "GitHub", href: site.socials.github },
    { label: "LinkedIn", href: site.socials.linkedin },
    { label: "YouTube", href: site.socials.youtube },
  ].filter((item) => item.href !== null);

  return (
    <footer className="border-t border-border bg-surface/50">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:justify-between">
          <div className="max-w-sm">
            <p className="text-lg font-bold">
              {site.name}
              <span className="text-accent">.</span>
            </p>
            <p className="mt-2 text-sm text-muted">{site.description}</p>
          </div>

          <nav aria-label="Footer navigation">
            <ul className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm">
              {footerLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-muted transition-colors hover:text-accent"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 text-sm text-muted sm:flex-row sm:items-center">
          <p>
            © {siteConfig.copyrightYear} {site.name}. All rights reserved.
          </p>
          {socials.length > 0 && (
            <div className="flex gap-5">
              {socials.map((item) => (
                <a
                  key={item.label}
                  href={item.href ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-accent"
                >
                  {item.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}