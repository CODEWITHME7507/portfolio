import { Suspense } from "react";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { getSiteInfo } from "@/lib/data/site";

// The public website frame: skip link, navigation bar, page area and footer.
// The admin area does not use this, so it gets its own frame.
export default async function SiteChrome({
  children,
}: {
  children: React.ReactNode;
}) {
  const site = await getSiteInfo();

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>
      <Suspense
        fallback={
          <header className="sticky top-0 z-50 h-16 border-b border-border bg-background/80 backdrop-blur-lg" />
        }
      >
        <Navbar siteName={site.name} />
      </Suspense>
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}