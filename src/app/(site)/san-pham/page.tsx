import type { Metadata } from "next";
import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { layPayload } from "@/components/mau-trang/chung";
import s from "@/components/mau-trang/mau-trang.module.css";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { absolute, siteUrl } from "@/lib/site";

import k from "./san-pham.module.css";

/**
 * /san-pham/ (T100, FR-017) — tuyến cố định kế nhiệm trang WordPress /san-pham/ (trang:9, đã duyệt trong url-cu.csv).
 * Bản này: danh sách nhóm sản phẩm cấp 1 đã xuất bản, chia "theo loại" và "theo hãng" (nhóm trùng slug một thương hiệu).
 * Bộ lọc theo nhóm/hãng/bước điểm ảnh (FR-013) thêm ở T079 trên cùng trang này.
 */
export const metadata: Metadata = {
  title: "Sản phẩm",
  description: "Màn hình LED, đèn sân khấu, thiết bị hiệu ứng, bộ xử lý hình ảnh và phụ kiện SKV Lighting cung cấp, theo loại và theo hãng.",
  alternates: { canonical: `${siteUrl}/san-pham/` },
  other: { "skv:id": "tuyen-co-dinh:san-pham" },
};

export const instant = false;

type Nhom = { id: number; ten: string; slug: string };

export default async function SanPhamPage() {
  const payload = await layPayload();
  const [capMot, hang] = await Promise.all([
    payload.find({ collection: "nhom-san-pham", where: { cha: { exists: false } }, limit: 100, depth: 0, sort: ["thuTu", "ten"], overrideAccess: false, select: { ten: true, slug: true } }),
    payload.find({ collection: "thuong-hieu", limit: 100, depth: 0, overrideAccess: false, select: { slug: true } }),
  ]);
  const slugHang = new Set((hang.docs as unknown as { slug: string }[]).map((h) => h.slug));
  const laNhomHang = (n: Nhom) => slugHang.has(n.slug) || slugHang.has(n.slug.replace(/-mled$/, ""));
  const tatCa = capMot.docs as unknown as Nhom[];
  const theoLoai = tatCa.filter((n) => !laNhomHang(n));
  const theoHang = tatCa.filter(laNhomHang);

  const [con, dem] = await Promise.all([
    theoLoai.length
      ? payload.find({ collection: "nhom-san-pham", where: { cha: { in: theoLoai.map((n) => n.id) } }, limit: 200, depth: 0, sort: ["thuTu", "ten"], overrideAccess: false, select: { ten: true, slug: true, cha: true } })
      : null,
    Promise.all(theoLoai.map((n) => payload.count({ collection: "san-pham", where: { nhom: { in: [n.id] } }, overrideAccess: false }).then((r) => r.totalDocs))),
  ]);
  const conCua = (id: number) => ((con?.docs ?? []) as unknown as (Nhom & { cha: number })[]).filter((c) => c.cha === id);
  const url = absolute("/san-pham/");

  return (
    <main className="container">
      <JsonLd
        nodes={[
          {
            "@type": "CollectionPage",
            "@id": `${url}#san-pham`,
            name: "Sản phẩm",
            url,
            hasPart: tatCa.map((n) => ({ "@type": "CollectionPage", name: n.ten, url: absolute(duongDanChuan(n.slug)) })),
          },
        ]}
      />
      <div className={s.dau}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/">Trang chủ</Link>
            </li>
            <li aria-current="page">Sản phẩm</li>
          </ol>
        </nav>
        <h1 className={s.tenSp}>Sản phẩm</h1>
      </div>

      {theoLoai.length ? (
        <section className={k.khoi} aria-labelledby="theo-loai">
          <h2 id="theo-loai" className={k.tieuDe}>
            Theo loại
          </h2>
          <ul className={k.luoiLoai}>
            {theoLoai.map((n, i) => (
              <li key={n.id} className={k.the}>
                <h3 className={k.tenNhom}>
                  <a href={duongDanChuan(n.slug)}>{n.ten}</a>
                </h3>
                <p className={k.dem}>{dinhDangSo(dem[i])} sản phẩm</p>
                {conCua(n.id).length ? (
                  <ul className={s.nhomCon} aria-label={`Nhóm con của ${n.ten}`}>
                    {conCua(n.id).map((c) => (
                      <li key={c.id}>
                        <a href={duongDanChuan(c.slug)}>{c.ten}</a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {theoHang.length ? (
        <section className={k.khoi} aria-labelledby="theo-hang">
          <h2 id="theo-hang" className={k.tieuDe}>
            Theo hãng
          </h2>
          <ul className={k.luoiHang}>
            {theoHang.map((n) => (
              <li key={n.id}>
                <a href={duongDanChuan(n.slug)} className={k.hang}>
                  {n.ten}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
