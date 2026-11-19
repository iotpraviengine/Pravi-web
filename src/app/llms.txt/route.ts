import { copy } from "@/i18n/copy";
import { localize, locales } from "@/i18n/config";
import { getContent } from "@/lib/content";
import { absolute } from "@/lib/site";

// /llms.txt (llmstxt.org): a plain summary of who the company is and which pages answer what, for AI
// assistants to read before quoting the site. Built from the same content as the pages, at build time.
export function GET() {
  const c = getContent("vi");
  const t = copy.vi;
  const s = c.siteInfo;
  const link = (name: string, path: string, note?: string) => `- [${name}](${absolute(path)})${note ? `: ${note}` : ""}`;

  const lines = [
    `# ${s.name}`,
    "",
    `> ${s.description}`,
    "",
    `${s.name} – ${s.tagline}. Pháp nhân: ${s.legalName} (MST ${s.taxCode}), thành lập năm ${s.founded}.`,
    `Liên hệ: hotline ${s.contact.hotline}, email ${s.contact.email}. Văn phòng: ${s.offices.map((o) => `${o.label}: ${o.address}`).join("; ")}.`,
    "",
    `## ${t.solutions.title}`,
    "",
    ...c.solutions.map((x) => link(x.name, `/giai-phap/${x.slug}`, x.subhead)),
    "",
    `## ${t.services.title}`,
    "",
    ...c.services.map((x) => link(x.name, `/dich-vu/${x.slug}`, x.subhead)),
    "",
    `## ${t.products.title}`,
    "",
    ...c.productGroups.map((g) => link(g.name, `/san-pham#${g.id}`, `${g.blurb} Hãng: ${[...new Set(g.items.map((p) => p.brand))].join(", ")}.`)),
    "",
    `## ${t.projects.title}`,
    "",
    ...c.projects.slice(0, 12).map((p) => link(p.title, `/du-an/${p.slug}`, [p.location, p.date].filter(Boolean).join(", "))),
    link(t.projects.title, "/du-an", `${c.projects.length} dự án`),
    "",
    "## Optional",
    "",
    link(t.about.title, "/gioi-thieu"),
    link(t.partners.title, "/doi-tac"),
    link(t.news.title, "/tin-tuc"),
    link(t.contact.title, "/lien-he"),
    ...locales.filter((l) => l !== "vi").map((l) => link(`Phiên bản ${l === "en" ? "tiếng Anh" : "tiếng Trung"}`, localize(l, "/"))),
    "",
  ];

  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
