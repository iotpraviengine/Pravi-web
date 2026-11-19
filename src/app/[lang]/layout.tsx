import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { FloatingContact } from "@/components/FloatingContact";
import { ScrollReveal } from "@/components/ScrollReveal";
import { themeScript } from "@/components/ThemeToggle";
import { JsonLd } from "@/components/JsonLd";
import { htmlLang, locales } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { organization, pageMetadata, website } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import "../globals.css";

// A compact, warm grotesk with Vietnamese glyphs, served from the site itself so every device sees the same face.
const face = Familjen_Grotesk({
  variable: "--font-face",
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

// Every language is prerendered (Cache Components needs at least one value per root param).
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t, c } = await getI18n();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: t.meta.title, template: `%s – ${c.siteInfo.name}` },
    description: c.siteInfo.description,
    applicationName: c.siteInfo.name,
    // the home page's own tags; every other page replaces them with its own (pageMetadata)
    ...pageMetadata({ locale, path: "/" }),
  };
}

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { locale, ui, c } = await getI18n();
  const { siteInfo } = c;

  return (
    // the theme script sets data-theme on <html> before React hydrates
    <html lang={htmlLang[locale]} className={face.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <JsonLd nodes={[organization(locale), website(locale)]} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          {ui.skip}
        </a>
        <Nav hotline={siteInfo.contact.hotline} hotlineTel={siteInfo.contact.hotlineTel} />
        <main id="main">{children}</main>
        <Footer />
        <FloatingContact contact={siteInfo.contact} />
        <ScrollReveal />
      </body>
    </html>
  );
}
