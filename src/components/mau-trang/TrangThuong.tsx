import Link from "next/link";

import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { lamSachHtml } from "@/lib/lamSachHtml";

import { layPayload } from "./chung";
import { DanhSachTrongMuc } from "./DanhSachTrongMuc";
import s from "./mau-trang.module.css";

/**
 * Mẫu trang thường (T068): tiêu đề + nội dung HTML đã làm sạch. Trang con nhiều tầng (ve-skv-lighting/tuyen-dung) có
 * đường dẫn vị trí qua các trang cha đang xuất bản (đọc với quyền khách).
 */
export async function TrangThuong({ doc }: { doc: Record<string, unknown> }) {
  const t = doc as unknown as { tieuDe: string; slug: string; noiDung?: string | null };
  const tang = t.slug.split("/");
  const slugCha = tang.slice(0, -1).map((_, i) => tang.slice(0, i + 1).join("/"));
  const payload = await layPayload();
  const chaR = slugCha.length
    ? await payload.find({ collection: "trang", where: { slug: { in: slugCha } }, limit: slugCha.length, depth: 0, overrideAccess: false, select: { tieuDe: true, slug: true } })
    : null;
  const cha = slugCha
    .map((sl) => (chaR?.docs as unknown as { tieuDe: string; slug: string }[] | undefined)?.find((d) => d.slug === sl))
    .filter((x): x is { tieuDe: string; slug: string } => Boolean(x));
  const noiDung = t.noiDung ? lamSachHtml(t.noiDung).html : "";
  return (
    <main className="container">
      <article className="container-narrow section-sm" style={{ paddingInline: 0 }}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/">Trang chủ</Link>
            </li>
            {cha.map((c) => (
              <li key={c.slug}>
                <a href={duongDanChuan(c.slug)}>{c.tieuDe}</a>
              </li>
            ))}
            <li aria-current="page">{t.tieuDe}</li>
          </ol>
        </nav>
        <h1 className={s.tenSp}>{t.tieuDe}</h1>
        {noiDung ? <div className="prose" data-van="noi-dung-trang" style={{ marginTop: 24 }} dangerouslySetInnerHTML={{ __html: noiDung }} /> : null}
        {/* Trang tổng mục (Dịch vụ, Về SKV, Thương hiệu…): liệt kê trang con theo menu (sườn FR-018). */}
        <DanhSachTrongMuc href={duongDanChuan(t.slug)} tieuDe={t.slug === "thuong-hieu" ? "Các thương hiệu" : "Trong mục này"} />
      </article>
    </main>
  );
}
