import type { Metadata } from "next";
import Link from "next/link";

import { OTimKiem } from "@/components/MenuChinh";
import s from "@/components/mau-trang/mau-trang.module.css";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { siteUrl } from "@/lib/site";
import { timKiem } from "@/lib/timKiem";

import k from "./tim-kiem.module.css";

/**
 * /tim-kiem/ (T108 — FR-014, FR-018; đưa lên từ T080): form GET, chạy khi tắt JavaScript. Trang kết quả KHÔNG cho Google
 * lập chỉ mục (sườn: trang tìm kiếm noindex), canonical về /tim-kiem/ không kèm truy vấn.
 */
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const metadata: Metadata = {
  title: "Tìm kiếm",
  robots: { index: false, follow: true },
  alternates: { canonical: `${siteUrl}/tim-kiem/` },
  other: { "skv:id": "tuyen-co-dinh:tim-kiem" },
};

export const instant = false;

export default async function TimKiem({ searchParams }: Props) {
  const q0 = (await searchParams).q;
  const q = (typeof q0 === "string" ? q0 : "").slice(0, 100).trim();
  const kq = await timKiem(q);
  const tong = kq.sanPham.length + kq.baiViet.length;
  return (
    <main className="container">
      <div className={s.dau}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/">Trang chủ</Link>
            </li>
            <li aria-current="page">Tìm kiếm</li>
          </ol>
        </nav>
        <h1 className={s.tenSp}>Tìm kiếm</h1>
        <div className={k.o}>
          <OTimKiem id="tim-trang" nhan="Tìm lại" />
        </div>
        {q ? (
          <p className={k.tom} role="status">
            {tong ? `${dinhDangSo(tong)} kết quả cho "${q}"` : `Không tìm thấy "${q}". Thử mã model (ví dụ H2, VX1000) hoặc gọi hotline để được tư vấn.`}
          </p>
        ) : null}
      </div>
      {kq.sanPham.length ? (
        <section className={k.khoi} aria-labelledby="kq-san-pham">
          <h2 id="kq-san-pham">Sản phẩm</h2>
          <ul>
            {kq.sanPham.map((m) => (
              <li key={m.slug}>
                <a href={duongDanChuan(m.slug)}>{m.ten}</a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {kq.baiViet.length ? (
        <section className={k.khoi} aria-labelledby="kq-bai-viet">
          <h2 id="kq-bai-viet">Bài viết</h2>
          <ul>
            {kq.baiViet.map((m) => (
              <li key={m.slug}>
                <a href={duongDanChuan(m.slug)}>{m.ten}</a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
