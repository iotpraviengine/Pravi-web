import type { MetadataRoute } from "next";
import { htmlLang, localize, locales } from "@/i18n/config";
import { getContent } from "@/lib/content";
import { getLegal } from "@/lib/legal";
import { absolute, pageUpdated } from "@/lib/site";

// Every page in every language, each listing its translations (hreflang) and the date its content last changed.
export default function sitemap(): MetadataRoute.Sitemap {
  const c = getContent();
  const newest = (posts: { date: string }[]) => posts[0]?.date; // collections are sorted newest first
  const pages: { path: string; priority: number; lastModified?: string }[] = [
    ...["/", "/giai-phap", "/dich-vu", "/san-pham", "/doi-tac", "/gioi-thieu", "/lien-he"].map((path) => ({
      path,
      priority: path === "/" ? 1 : 0.8,
    })),
    { path: "/du-an", priority: 0.8, lastModified: newest(c.projects) },
    { path: "/tin-tuc", priority: 0.8, lastModified: newest(c.news) },
    ...c.solutions.map((s) => ({ path: `/giai-phap/${s.slug}`, priority: 0.9 })),
    ...c.services.map((s) => ({ path: `/dich-vu/${s.slug}`, priority: 0.8 })),
    ...c.projects.map((p) => ({ path: `/du-an/${p.slug}`, lastModified: p.date, priority: 0.6 })),
    ...c.news.map((p) => ({ path: `/tin-tuc/${p.slug}`, lastModified: p.date, priority: 0.5 })),
    { path: "/chinh-sach-bao-mat", priority: 0.2, lastModified: getLegal("privacy", "vi").updated },
  ];
  const url = (path: string, l: (typeof locales)[number]) => absolute(localize(l, path));
  return pages.flatMap(({ path, lastModified, ...rest }) =>
    locales.map((l) => ({
      url: url(path, l),
      lastModified: lastModified ?? pageUpdated(path),
      ...rest,
      alternates: {
        languages: { ...Object.fromEntries(locales.map((x) => [htmlLang[x], url(path, x)])), "x-default": url(path, "vi") },
      },
    })),
  );
}
