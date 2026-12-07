import Link from "next/link";

import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { lamSachHtml } from "@/lib/lamSachHtml";

import { chuThuong, layPayload } from "./chung";
import type { CauHoi } from "@/fields/xacMinh";
import { docDieuHuong, tatCaMuc } from "@/lib/dieuHuong";

import { DanhSachTrongMuc } from "./DanhSachTrongMuc";
import { KhoiChungToiLaAi } from "./KhoiChungToiLaAi";
import { KhoiHoiDap } from "./KhoiHoiDap";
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
  // Rà soát 07/12: trang chỉ một H1 (tiêu đề). H1 trong nội dung CMS lặp tiêu đề thì bỏ, H1 khác hạ thành H2 (như bài viết 55094c6).
  const rong0 = new RegExp(`[${String.fromCharCode(0x200b)}-${String.fromCharCode(0x200d)}${String.fromCharCode(0xfeff)}]`, "g");
  const chuan = (x: string) => x.replace(rong0, "").replace(/\s+/g, "").toLowerCase();
  const noiDung = t.noiDung
    ? lamSachHtml(t.noiDung).html.replace(/<h1(\s[^>]*)?>([\s\S]*?)<\/h1>/gi, (_m, tt: string | undefined, ben: string) =>
        chuan(chuThuong(ben)) === chuan(t.tieuDe) ? "" : `<h2${tt ?? ""}>${ben}</h2>`,
      )
    : "";
  // Trang cấp 1 nằm trong menu con của một mục (Lắp đặt màn LED dưới Dịch vụ): breadcrumb qua mục đó (sườn FR-018).
  const href = duongDanChuan(t.slug);
  const dh = await docDieuHuong();
  const mucCha = cha.length ? undefined : tatCaMuc(dh).find((m) => m.href && m.href !== href && m.con.some((c) => c.href === href));
  // Dịch vụ: khối nhận báo giá theo ngữ cảnh (Fable S-11).
  const laDichVu = href === "/dich-vu/" || tatCaMuc(dh).some((m) => m.href === "/dich-vu/" && m.con.some((c) => c.href === href));
  return (
    <main className="container">
      <article className="container-narrow section-sm" style={{ paddingInline: 0 }}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/" prefetch={false}>Trang chủ</Link>
            </li>
            {mucCha ? (
              <li>
                <a href={mucCha.href!}>{mucCha.nhan}</a>
              </li>
            ) : null}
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
        <DanhSachTrongMuc href={href} tieuDe={t.slug === "thuong-hieu" ? "Các thương hiệu" : "Trong mục này"} />
        {/* Fable F-05: trang tổng /dich-vu/ đã liệt kê dịch vụ 3 lần → không thêm khối; trang dịch vụ con dùng bản gọn. */}
        {laDichVu && href !== "/dich-vu/" ? <KhoiChungToiLaAi trangHienTai={href} gon /> : null}
        <KhoiHoiDap ds={(doc as { hoiDap?: CauHoi[] | null }).hoiDap} />
      </article>
    </main>
  );
}
