import Hero from "@/components/home/Hero";
import { getSiteInfo } from "@/lib/data/site";

export default async function Home() {
  const site = await getSiteInfo();

  return (
    <Hero
      name={site.name}
      initials={site.initials}
      role={site.role}
      tagline={site.tagline}
      bio={site.bio}
      avatarUrl={site.avatarUrl}
    />
  );
}