import type { Metadata } from "next";
import Link from "next/link";

import { BoLocCot } from "@/components/BoLocCot";
import { JsonLd } from "@/components/JsonLd";
import { laySanPhamCongKhai, layPayload, TheSanPham } from "@/components/mau-trang/chung";
import { DaiLogoChay } from "@/components/mau-trang/DaiLogoChay";
import s from "@/components/mau-trang/mau-trang.module.css";
import { chuoiNhieu, coLocNhieu, docThamSoNhieu, tinhNhieu } from "@/lib/boLocNhieu";
import { docDuLieuLoc } from "@/lib/boLocMayChu";
import { docCayNhom } from "@/lib/cayNhom";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { MOI_TRANG, tongSoTrang } from "@/lib/phanTrang";
import { absolute, siteUrl } from "@/lib/site";

import k from "./san-pham.module.css";

/**
 * /san-pham/ (T100, T105 — FR-017, FR-018): tuyến cố định kế nhiệm trang WordPress /san-pham/ (trang:9).
 * Người dùng duyệt 28/11: vào là thấy ngay lưới sản phẩm và bộ lọc cột trái; đổi lọc là lưới ra ngay sản phẩm khớp
 * (src/lib/boLocNhieu.ts — Hãng, Loại chọn nhiều; ô thông số theo nhóm). Thay bố cục 25/11 (ô nhóm thiết bị, bộ lọc chỉ khi lọc).
 * URL: ?nhom=&loai=…&hang=…&moiTruong=&buoc=&sx=&trang= — form GET, chạy khi tắt JavaScript; đường dẫn lọc cũ vẫn hiểu.
 * Trang có điều kiện lọc KHÔNG cho Google lập chỉ mục (noindex, không canonical); /san-pham/ không lọc: index, canonical.
 */
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const MO_TA = "Màn hình LED, bộ xử lý hình ảnh, linh kiện màn LED, đèn sân khấu, thiết bị hiệu ứng và vật tư SKV Lighting cung cấp — lọc theo nhóm, hãng, thông số.";

async function docTrang(sp: Record<string, string | string[] | undefined>) {
  const payload = await layPayload();
  const cay = await docCayNhom(payload);
  const { ds, nc } = await docDuLieuLoc(cay, null);
  return { t: docThamSoNhieu(sp, nc), ds, nc };
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { t } = await docTrang(await searchParams);
  const loc = coLocNhieu(t);
  const phu = !loc && (t.trang > 1 || t.sx !== "mac-dinh");
  return {
    title: loc ? "Lọc sản phẩm" : t.trang > 1 ? `Sản phẩm – trang ${t.trang}` : "Sản phẩm",
    description: MO_TA,
    // P7-07: trang lọc chỉ noindex, không kèm canonical trỏ trang khác. Trang 2+ / đổi sắp xếp: không canonical về trang 1.
    ...(loc ? { robots: { index: false, follow: true } } : phu ? {} : { alternates: { canonical: `${siteUrl}/san-pham/` } }),
    other: { "skv:id": "tuyen-co-dinh:san-pham" },
  };
}

/** Giải pháp gợi ý cạnh tiêu đề kết quả (người dùng 03/12): trang nhóm đang xuất bản, có công trình đã làm và cấu hình gợi ý. */
const GIAI_PHAP = [
  { href: "/man-hinh-led-trong-nha/", ten: "LED trong nhà", anh: "/images/solutions/hoi-truong-2.webp" },
  { href: "/man-hinh-led-ngoai-troi/", ten: "LED ngoài trời", anh: "/images/solutions/quang-cao-ngoai-troi-2.webp" },
  { href: "/man-hinh-led-hoi-truong/", ten: "Hội trường", anh: "/images/solutions/hoi-truong.webp" },
  { href: "/man-hinh-led-san-khau/", ten: "Sân khấu", anh: "/images/solutions/san-khau-su-kien-2.webp" },
  { href: "/man-hinh-led-su-kien/", ten: "Sự kiện", anh: "/images/solutions/san-khau-su-kien.webp" },
  { href: "/man-hinh-led-phong-hop/", ten: "Phòng họp", anh: "/images/solutions/phong-hop.webp" },
  { href: "/man-hinh-led-quang-cao/", ten: "Quảng cáo", anh: "/images/solutions/quang-cao-ngoai-troi-3.webp" },
  { href: "/man-hinh-led-karaoke-bar/", ten: "Karaoke, bar", anh: "/images/solutions/bar-karaoke-3.webp" },
  { href: "/giai-phap/", ten: "Tất cả giải pháp", anh: "/images/solutions/san-khau-su-kien-3.webp" },
];

export const instant = false;

export default async function SanPhamPage({ searchParams }: Props) {
  const { t, ds, nc } = await docTrang(await searchParams);
  const r = tinhNhieu(ds, t, nc);
  const soTrang = tongSoTrang(r.kq.length);
  const trang = Math.min(t.trang, soTrang);
  const idsTrang = r.kq.slice((trang - 1) * MOI_TRANG, trang * MOI_TRANG).map((x) => x.id);
  const the = idsTrang.length ? (await laySanPhamCongKhai({ id: { in: idsTrang } }, MOI_TRANG, 1)).docs : [];
  const theoId = new Map(the.map((x) => [Number(x.id), x]));
  const theSapXep = idsTrang.map((i) => theoId.get(i)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const nhomChon = r.nhom.find((n) => n.chon);
  const url = absolute("/san-pham/");
  const lk = (n: number) => `/san-pham/${chuoiNhieu({ ...t, trang: n })}`;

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
              numberOfItems: r.kq.length,
              itemListElement: theSapXep.map((x, i) => ({ "@type": "ListItem", position: (trang - 1) * MOI_TRANG + i + 1, name: x.ten, url: absolute(duongDanChuan(x.slug)) })),
            },
          },
        ]}
      />
      <div className={`${s.dau} ${k.dauGon}`}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/">Trang chủ</Link>
            </li>
            <li aria-current="page">Sản phẩm</li>
          </ol>
        </nav>
        <h1 className={`${s.tenSp} ${k.tieuDeTrang}`}>Sản phẩm</h1>
      </div>
      <DaiLogoChay />

      <BoLocCot t={t} nhom={r.nhom} hang={r.hang} moiTruong={r.moiTruong} buoc={r.buoc} chip={r.chip} soKq={r.kq.length} tieuDe={nhomChon?.nhan ?? "Tất cả sản phẩm"} giaiPhap={GIAI_PHAP}>
        <div className={k.luoiSp}>
          {theSapXep.map((x, i) => (
            <TheSanPham key={x.id} sp={x} som={i < 4} />
          ))}
        </div>
        {soTrang > 1 ? (
          <nav className={s.phanTrang} aria-label="Phân trang sản phẩm">
            {trang > 1 ? (
              <a href={lk(trang - 1)} rel="prev">
                ← Trang trước
              </a>
            ) : null}
            <ol>
              {Array.from({ length: soTrang }, (_, i) => i + 1).map((n) => (
                <li key={n}>
                  {n === trang ? (
                    <span aria-current="page">{n}</span>
                  ) : (
                    <a href={lk(n)} aria-label={`Trang ${n}`}>
                      {n}
                    </a>
                  )}
                </li>
              ))}
            </ol>
            {trang < soTrang ? (
              <a href={lk(trang + 1)} rel="next">
                Trang sau →
              </a>
            ) : null}
          </nav>
        ) : null}
      </BoLocCot>
    </main>
  );
}
