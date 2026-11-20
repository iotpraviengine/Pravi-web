import type { Metadata } from "next";
import Link from "next/link";

import { DanhSachTrongMuc } from "@/components/mau-trang/DanhSachTrongMuc";
import { layPayload } from "@/components/mau-trang/chung";
import s from "@/components/mau-trang/mau-trang.module.css";
import { siteUrl } from "@/lib/site";

import k from "./tai-nguyen.module.css";

/**
 * /tai-nguyen/ (T106, FR-018) — tuyến cố định mới theo sườn ("Tài nguyên thì vô hạn"): trang con theo menu (phần mềm,
 * video, hỏi đáp…) + thư viện catalogue PDF (giữ đường dẫn PDF cũ), nhóm theo hãng. Kiến thức, so sánh, thuật ngữ, công cụ
 * tính chưa có nội dung nên chưa hiện (khối thiếu dữ liệu thì ẩn).
 */
export const metadata: Metadata = {
  title: "Tài nguyên",
  description: "Catalogue PDF, phần mềm, dữ liệu tải về, video và hỏi đáp về màn hình LED, bộ xử lý hình ảnh, đèn sân khấu của SKV Lighting.",
  alternates: { canonical: `${siteUrl}/tai-nguyen/` },
  other: { "skv:id": "tuyen-co-dinh:tai-nguyen" },
};

export const instant = false;

type Tl = { id: number; ten: string; tenBan?: string | null; hang?: { ten?: string } | number | null; file?: { url?: string | null } | number | null };

export default async function TaiNguyen() {
  const payload = await layPayload();
  const r = await payload.find({ collection: "tai-lieu", limit: 200, depth: 1, sort: "ten", overrideAccess: false, select: { ten: true, tenBan: true, hang: true, file: true } });
  const ds = (r.docs as unknown as Tl[]).filter((t) => t.file && typeof t.file === "object" && t.file.url);
  const theoHang = new Map<string, Tl[]>();
  for (const t of ds) {
    const h = (t.hang && typeof t.hang === "object" && t.hang.ten) || "Khác";
    theoHang.set(h, [...(theoHang.get(h) ?? []), t]);
  }
  const hang = [...theoHang.keys()].sort((a, b) => (a === "Khác" ? 1 : b === "Khác" ? -1 : a.localeCompare(b, "vi")));

  return (
    <main className="container">
      <div className={s.dau}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/">Trang chủ</Link>
            </li>
            <li aria-current="page">Tài nguyên</li>
          </ol>
        </nav>
        <h1 className={s.tenSp}>Tài nguyên</h1>
        <p className={s.moTaNhom}>Catalogue, phần mềm, dữ liệu tải về, video và hỏi đáp về thiết bị SKV Lighting cung cấp.</p>
        <DanhSachTrongMuc href="/tai-nguyen/" />
      </div>
      {ds.length ? (
        <section className={k.thuVien} aria-labelledby="catalogue">
          <h2 id="catalogue">Catalogue PDF</h2>
          {hang.map((h) => (
            <div key={h} className={k.nhom}>
              <h3>{h}</h3>
              <ul>
                {theoHang.get(h)!.map((t) => (
                  <li key={t.id}>
                    <a href={(t.file as { url: string }).url}>
                      {t.ten}
                      {t.tenBan ? <span className={k.ban}> · {t.tenBan}</span> : null}
                      <span className={k.loai}> PDF</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ) : null}
    </main>
  );
}
