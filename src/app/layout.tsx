import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { getSiteInfo } from "@/lib/data/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// The browser tab title and search description come from your profile and
// settings in the database.
export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteInfo();
  return {
    title: {
      default: `${site.name} | ${site.role}`,
      template: `%s | ${site.name}`,
    },
    description: site.description,
  };
}

// Dark is the default. Light is used only if the visitor chose it before.
const themeScript = `
(function () {
  try {
    if (localStorage.getItem("theme") !== "light") {
      document.documentElement.classList.add("dark");
    }
  } catch (e) {
    document.documentElement.classList.add("dark");
  }
})();
`;

// The root layout holds only what every page shares (fonts and theme).
// The public site frame lives in src/components/layout/SiteChrome.tsx and the
// admin frame in src/app/admin/(protected)/layout.tsx.
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col">
        <Script id="theme-init" strategy="beforeInteractive">
          {themeScript}
        </Script>
        {children}
      </body>
    </html>
  );
}