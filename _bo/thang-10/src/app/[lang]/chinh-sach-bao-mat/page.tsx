import type { Metadata } from "next";
import { Breadcrumb } from "@/components/ui";
import { fmt } from "@/i18n/config";
import { getI18n } from "@/i18n/server";
import { pageMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/content";
import { getLegal } from "@/lib/legal";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getI18n();
  const doc = getLegal("privacy", locale);
  return pageMetadata({ locale, path: "/chinh-sach-bao-mat", title: doc.title, description: doc.summary });
}

export default async function PrivacyPage() {
  const { locale, ui } = await getI18n();
  const doc = getLegal("privacy", locale);

  return (
    <article>
      <header className="article-head">
        <div className="container-narrow">
          <Breadcrumb items={[{ href: "/", label: ui.common.home }, { label: doc.title }]} />
          <h1 className="headline">{doc.title}</h1>
          <p className="lead" style={{ marginTop: 16 }}>
            {doc.summary}
          </p>
          <p className="small muted legal-updated">
            {fmt(ui.common.updated, { date: formatDate(doc.updated, locale) })}
          </p>
        </div>
      </header>
      <div className="section-sm" style={{ paddingTop: 0 }}>
        <div className="container-narrow">
          <div className="prose prose-legal" dangerouslySetInnerHTML={{ __html: doc.html }} />
        </div>
      </div>
    </article>
  );
}
