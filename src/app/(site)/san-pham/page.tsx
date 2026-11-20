import type { Metadata } from "next";
import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { layPayload } from "@/components/mau-trang/chung";
import s from "@/components/mau-trang/mau-trang.module.css";
import { demSanPham, docCayNhom } from "@/lib/cayNhom";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { absolute, siteUrl } from "@/lib/site";

import k from "./san-pham.module.css";

/**
 * /san-pham/ (T100, T105 — FR-017, FR-018): tuyến cố định kế nhiệm trang WordPress /san-pham/ (trang:9).
 * Khung "Trang tổng mục" của sườn: giới thiệu mục → nhóm lớn theo LOẠI THIẾT BỊ, mỗi nhóm kèm các hub → nhận báo giá.
 * Hãng nằm ở /thuong-hieu/, ứng dụng ở /giai-phap/. Bộ lọc (FR-013) thêm ở T079.
 */
export const metadata: Metadata = {
  title: "Sản phẩm",
  description: "Màn hình LED, bộ xử lý hình ảnh, linh kiện màn LED, đèn sân khấu, thiết bị hiệu ứng và vật tư SKV Lighting cung cấp, chia theo loại thiết bị.",
  alternates: { canonical: `${siteUrl}/san-pham/` },
  other: { "skv:id": "tuyen-co-dinh:san-pham" },
};

export const instant = false;

export default async function SanPhamPage() {
  const payload = await layPayload();
  const cay = await docCayNhom(payload);
  const lon = await Promise.all(
    cay
      .con(null)
      .filter((n) => n.loaiNhom === "loai-thiet-bi")
      .map(async (n) => ({
        ...n,
        so: await demSanPham(payload, cay, n.id),
        hub: (await Promise.all(cay.con(n.id).filter((c) => c.loaiNhom !== "khac").map(async (c) => ({ ...c, so: await demSanPham(payload, cay, c.id) })))).filter((c) => c.so > 0),
      })),
  );
  const nhomLon = lon.filter((n) => n.so > 0);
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
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: nhomLon.length,
              itemListElement: nhomLon.map((n, i) => ({ "@type": "ListItem", position: i + 1, name: n.ten, url: absolute(duongDanChuan(n.slug)) })),
            },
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
        <p className={s.moTaNhom}>
          Thiết bị SKV Lighting cung cấp, chia theo loại thiết bị. Tìm theo hãng ở mục <Link href="/thuong-hieu/">Thương hiệu</Link>, theo không gian sử dụng ở mục{" "}
          <Link href="/giai-phap/">Giải pháp</Link>.
        </p>
      </div>

      <ul className={k.luoiLoai} aria-label="Nhóm sản phẩm">
        {nhomLon.map((n) => (
          <li key={n.id} className={k.the}>
            <h2 className={k.tenNhom}>
              <a href={duongDanChuan(n.slug)}>{n.ten}</a>
            </h2>
            <p className={k.dem}>{dinhDangSo(n.so)} sản phẩm</p>
            {n.hub.length ? (
              <ul className={s.nhomCon} aria-label={`Nhóm nhỏ của ${n.ten}`}>
                {n.hub.map((c) => (
                  <li key={c.id}>
                    <a href={duongDanChuan(c.slug)}>
                      {c.ten} <span className={s.demNhom}>{dinhDangSo(c.so)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>

      <section className={k.cuoi} aria-label="Nhận báo giá">
        <p>Chưa chắc chọn thiết bị nào? Gửi nhu cầu, SKV tư vấn cấu hình và báo giá.</p>
        <Link className="btn btn-primary" href="/bao-gia/?nguon=san-pham">
          Nhận báo giá
        </Link>
      </section>
    </main>
  );
}
