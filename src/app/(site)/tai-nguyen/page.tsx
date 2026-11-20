import type { Metadata } from "next";
import Link from "next/link";

import { DanhSachTrongMuc } from "@/components/mau-trang/DanhSachTrongMuc";
import { layPayload } from "@/components/mau-trang/chung";
import s from "@/components/mau-trang/mau-trang.module.css";
import { siteUrl } from "@/lib/site";

import k from "./tai-nguyen.module.css";

/**
 * /tai-nguyen/ (T106, FR-018) — tuyến cố định mới theo sườn ("Tài nguyên thì vô hạn"): trang con theo menu (phần mềm,
 * video, hỏi đáp…) + thư viện tài liệu PDF (giữ đường dẫn PDF cũ), chia theo loại rồi theo hãng. Kiến thức, so sánh,
 * thuật ngữ, công cụ tính chưa có nội dung nên chưa hiện (khối thiếu dữ liệu thì ẩn).
 */
export const metadata: Metadata = {
  title: "Tài nguyên",
  description: "Catalogue, datasheet, hướng dẫn PDF, phần mềm, dữ liệu tải về, video và hỏi đáp về thiết bị SKV Lighting cung cấp.",
  alternates: { canonical: `${siteUrl}/tai-nguyen/` },
  other: { "skv:id": "tuyen-co-dinh:tai-nguyen" },
};

export const instant = false;

type Tl = { id: number; ten: string; loai: string; tenBan?: string | null; hang?: { ten?: string } | number | null; file?: { url?: string | null } | number | null };

const LOAI: { giaTri: string; ten: string }[] = [
  { giaTri: "catalog", ten: "Catalogue" },
  { giaTri: "datasheet", ten: "Datasheet, thông số hãng" },
  { giaTri: "huong-dan", ten: "Hướng dẫn sử dụng" },
];

export default async function TaiNguyen() {
  const payload = await layPayload();
  // Lấy HẾT tài liệu có tệp (không giới hạn số lượng, lọc ở truy vấn — Fable S-07).
  const r = await payload.find({
    collection: "tai-lieu",
    where: { file: { exists: true } },
    pagination: false,
    limit: 0,
    depth: 1,
    sort: "ten",
    overrideAccess: false,
    select: { ten: true, loai: true, tenBan: true, hang: true, file: true },
  });
  const ds = (r.docs as unknown as Tl[]).filter((t) => t.file && typeof t.file === "object" && t.file.url);
  const tenHang = (t: Tl) => (t.hang && typeof t.hang === "object" && t.hang.ten) || "";
  const khoi = LOAI.map((l) => ({
    ...l,
    tl: ds.filter((t) => t.loai === l.giaTri).sort((a, b) => tenHang(a).localeCompare(tenHang(b), "vi") || a.ten.localeCompare(b.ten, "vi")),
  })).filter((l) => l.tl.length);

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
        <p className={s.moTaNhom}>Tài liệu PDF, phần mềm, dữ liệu tải về, video và hỏi đáp về thiết bị SKV Lighting cung cấp.</p>
        <DanhSachTrongMuc href="/tai-nguyen/" />
      </div>
      {khoi.map((l) => (
        <section key={l.giaTri} className={k.thuVien} aria-labelledby={`tl-${l.giaTri}`}>
          <h2 id={`tl-${l.giaTri}`}>{l.ten}</h2>
          <div className={k.nhom}>
            <ul>
              {l.tl.map((t) => (
                <li key={t.id}>
                  <a href={(t.file as { url: string }).url}>
                    {tenHang(t) ? <span className={k.ban}>{tenHang(t)} · </span> : null}
                    {t.ten}
                    {t.tenBan ? <span className={k.ban}> · {t.tenBan}</span> : null}
                    <span className={k.loai}> PDF</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </main>
  );
}
