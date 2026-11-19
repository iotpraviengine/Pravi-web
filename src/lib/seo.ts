// Page metadata and schema.org structured data (JSON-LD), shared by every page so search engines and AI
// assistants read the same facts the visitor sees.
import type { Metadata } from "next";
import { htmlLang, localize, type Locale } from "@/i18n/config";
import { alternates } from "@/i18n/server";
import { getContent } from "@/lib/content";
import { absolute, pageUpdated, siteUrl } from "@/lib/site";

const ogLocale: Record<Locale, string> = { vi: "vi_VN", en: "en_US", zh: "zh_CN" };
const defaultImage = { url: "/images/home/hero.webp", width: 2400, height: 1350 };

/**
 * Title, description, canonical + hreflang and a complete Open Graph block (with og:url) for one page.
 * A page's openGraph replaces the layout's rather than merging with it, so every field is set here.
 */
export function pageMetadata(o: {
  locale: Locale;
  path: string;
  title?: string;
  description?: string;
  image?: string;
  type?: "website" | "article";
  publishedTime?: string;
}): Metadata {
  const { locale, path, type = "website" } = o;
  const modifiedTime = o.publishedTime ?? pageUpdated(path);
  return {
    ...(o.title ? { title: o.title } : {}),
    ...(o.description ? { description: o.description } : {}),
    alternates: alternates(locale, path),
    openGraph: {
      type,
      url: localize(locale, path),
      siteName: getContent(locale).siteInfo.name,
      locale: ogLocale[locale],
      images: [o.image ? { url: o.image } : defaultImage],
      ...(type === "article" ? { publishedTime: o.publishedTime, modifiedTime } : {}),
    },
  };
}

// ---------- JSON-LD ----------

type Node = Record<string, unknown>;
const orgId = `${siteUrl}/#organization`;
const siteId = `${siteUrl}/#website`;
const pageUrl = (locale: Locale, path: string) => absolute(localize(locale, path));

/** The company: who stands behind every page (referenced by @id from the other nodes). */
export function organization(locale: Locale): Node {
  const s = getContent(locale).siteInfo;
  const tel = (local: string) => "+84" + local.slice(1);
  return {
    "@type": "Organization",
    "@id": orgId,
    name: s.name,
    legalName: s.legalName,
    url: pageUrl(locale, "/"),
    logo: { "@type": "ImageObject", url: absolute("/images/brand/skv-logo.png") },
    description: s.description,
    foundingDate: String(s.founded),
    taxID: s.taxCode,
    email: s.contact.email,
    telephone: tel(s.contact.hotlineTel),
    address: s.offices.map((o) => ({ "@type": "PostalAddress", streetAddress: o.address, addressCountry: "VN" })),
    areaServed: { "@type": "Country", name: "Vietnam" },
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer service",
        telephone: tel(s.contact.hotlineTel),
        email: s.contact.email,
        areaServed: "VN",
        availableLanguage: ["vi", "en", "zh"],
      },
    ],
    sameAs: s.social.map((x) => x.url),
  };
}

/** The site itself, in this language. */
export function website(locale: Locale): Node {
  return {
    "@type": "WebSite",
    "@id": siteId,
    url: pageUrl(locale, "/"),
    name: getContent(locale).siteInfo.name,
    inLanguage: htmlLang[locale],
    publisher: { "@id": orgId },
  };
}

/** Trail of pages above this one; the last item is the page itself. Paths are language-free. */
export function breadcrumbs(locale: Locale, items: { name: string; path: string }[]): Node {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: pageUrl(locale, it.path) })),
  };
}

/** A solution or service page: what is offered, by whom, where. */
export function service(locale: Locale, o: { path: string; name: string; description: string; image: string }): Node {
  const updated = pageUpdated(o.path);
  return {
    "@type": "Service",
    "@id": `${pageUrl(locale, o.path)}#service`,
    name: o.name,
    serviceType: o.name,
    description: o.description,
    url: pageUrl(locale, o.path),
    image: absolute(o.image),
    provider: { "@id": orgId },
    areaServed: { "@type": "Country", name: "Vietnam" },
    inLanguage: htmlLang[locale],
    ...(updated ? { dateModified: updated } : {}),
  };
}

/** A project write-up or news post. */
export function article(
  locale: Locale,
  o: { type: "Article" | "NewsArticle"; path: string; headline: string; description: string; image: string; date: string },
): Node {
  return {
    "@type": o.type,
    headline: o.headline,
    description: o.description,
    image: [absolute(o.image)],
    datePublished: o.date,
    dateModified: o.date,
    inLanguage: htmlLang[locale],
    mainEntityOfPage: pageUrl(locale, o.path),
    author: { "@id": orgId },
    publisher: { "@id": orgId },
  };
}

/** Questions and answers shown on the page (only ever from the visible FAQ). */
export function faqPage(items: { q: string; a: string }[]): Node {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({ "@type": "Question", name: it.q, acceptedAnswer: { "@type": "Answer", text: it.a } })),
  };
}
