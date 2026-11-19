import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { defaultLocale, fmt, type Locale } from "@/i18n/config";
import { getContent, renderMarkdown } from "@/lib/content";

export type LegalDoc = { title: string; summary: string; updated: string; html: string };

// Legal pages live in content/legal/<doc>.<locale>.md (Vietnamese is the fallback). The company details
// in them are placeholders – {name}, {legalName}, {taxCode}, {address}, {email}, {hotline} – filled from
// site.json, so a change of brand or address updates every policy at once.
export function getLegal(doc: "privacy", locale: Locale): LegalDoc {
  const dir = path.join(process.cwd(), "content", "legal");
  const own = path.join(dir, `${doc}.${locale}.md`);
  const file = fs.existsSync(own) ? own : path.join(dir, `${doc}.${defaultLocale}.md`);
  const { data, content } = matter(fs.readFileSync(file, "utf8"));

  const { siteInfo } = getContent(locale);
  const values = {
    name: siteInfo.name,
    legalName: siteInfo.legalName,
    taxCode: siteInfo.taxCode,
    address: siteInfo.offices[0]?.address ?? "",
    email: siteInfo.contact.email,
    hotline: siteInfo.contact.hotline,
  };
  // YAML reads a bare date as a Date object
  const updated = data.updated instanceof Date ? data.updated.toISOString().slice(0, 10) : String(data.updated);

  return {
    title: fmt(String(data.title), values),
    summary: fmt(String(data.summary), values),
    updated,
    html: renderMarkdown(fmt(content, values)),
  };
}
