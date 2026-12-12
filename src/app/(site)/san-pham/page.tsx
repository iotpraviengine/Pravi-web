import type { Metadata } from "next";
import Link from "next/link";

import { BoLocCot } from "@/components/BoLocCot";
import { JsonLd } from "@/components/JsonLd";
import {
  laySanPhamCongKhai,
  layPayload,
} from "@/components/mau-trang/chung";
import { DaiLogoG2 } from "@/components/mau-trang/DaiLogoG2";
import { GoiYGiaiPhapG2 } from "@/components/mau-trang/GoiYGiaiPhapG2";
import { HienDanG2 } from "@/components/mau-trang/HienDanG2";
import { PhanTrangG2 } from "@/components/mau-trang/PhanTrangG2";
import { layDongPhu } from "@/components/mau-trang/dong-phu-sp";
import {
  chuoiNhieu,
  coLocNhieu,
  docThamSoNhieu,
  tinhNhieu,
} from "@/lib/boLocNhieu";
import { docDuLieuLoc } from "@/lib/boLocMayChu";
import { docCayNhom } from "@/lib/cayNhom";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { tongSoTrang } from "@/lib/phanTrang";
import { absolute, siteUrl } from "@/lib/site";

import { TheSpG2 } from "@/components/mau-trang/TheSpG2";
import { docLienHe } from "@/lib/lienHe";

import "@/app/(site)/g2/trang-san-pham.css";

/**
 * /san-pham/ (T100, T105 — FR-017, FR-018): tuyến cố định kế nhiệm trang WordPress /san-pham/ (trang:9).
 * Người dùng duyệt 28/11: vào là thấy ngay lưới sản phẩm và bộ lọc cột trái; đổi lọc là lưới ra ngay sản phẩm khớp
 * (src/lib/boLocNhieu.ts — Hãng, Loại chọn nhiều; ô thông số theo nhóm). Thay bố cục 25/11 (ô nhóm thiết bị, bộ lọc chỉ khi lọc).
 * URL: ?nhom=&loai=…&hang=…&moiTruong=&buoc=&sx=&trang= — form GET, chạy khi tắt JavaScript; đường dẫn lọc cũ vẫn hiểu.
 * Trang có điều kiện lọc KHÔNG cho Google lập chỉ mục (noindex, không canonical); /san-pham/ không lọc: index, canonical.
 */
type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const MO_TA =
  "Màn hình LED, bộ xử lý hình ảnh, linh kiện màn LED, đèn sân khấu, thiết bị hiệu ứng và vật tư SKV Lighting cung cấp — lọc theo nhóm, hãng, thông số.";

// 12 thẻ: 3 hàng trên lưới 4 cột, 6 hàng trên điện thoại 2 cột.
const MOI_TRANG = 12;

async function docTrang(sp: Record<string, string | string[] | undefined>) {
  const payload = await layPayload();
  const cay = await docCayNhom(payload);
  const { ds, nc } = await docDuLieuLoc(cay, null);
  return { t: docThamSoNhieu(sp, nc), ds, nc, cay };
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { t } = await docTrang(await searchParams);
  const loc = coLocNhieu(t);
  const phu = !loc && (t.trang > 1 || t.sx !== "mac-dinh");
  return {
    title: loc
      ? "Lọc sản phẩm"
      : t.trang > 1
        ? `Sản phẩm – trang ${t.trang}`
        : "Sản phẩm",
    description: MO_TA,
    // P7-07: trang lọc chỉ noindex, không kèm canonical trỏ trang khác. Trang 2+ / đổi sắp xếp: không canonical về trang 1.
    ...(loc
      ? { robots: { index: false, follow: true } }
      : phu
        ? {}
        : { alternates: { canonical: `${siteUrl}/san-pham/` } }),
    other: { "skv:id": "tuyen-co-dinh:san-pham" },
  };
}

export const instant = false;

export default async function SanPhamPage({ searchParams }: Props) {
  const { t, ds, nc, cay } = await docTrang(await searchParams);
  const r = tinhNhieu(ds, t, nc);
  const soTrang = tongSoTrang(r.kq.length, MOI_TRANG);
  const trang = Math.min(t.trang, soTrang);
  const idsTrang = r.kq
    .slice((trang - 1) * MOI_TRANG, trang * MOI_TRANG)
    .map((x) => x.id);
  const the = idsTrang.length
    ? (await laySanPhamCongKhai({ id: { in: idsTrang } }, MOI_TRANG, 1)).docs
    : [];
  const theoId = new Map(the.map((x) => [Number(x.id), x]));
  const theSapXep = idsTrang
    .map((i) => theoId.get(i))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const url = absolute("/san-pham/");
  const lk = (n: number) => `/san-pham/${chuoiNhieu({ ...r.t, trang: n })}`;
  const [lh, dongPhu] = await Promise.all([docLienHe(), layDongPhu(idsTrang)]);
  const nhomChon = r.nhom.find((n) => n.chon);

  return (
    <main data-g2="san-pham">
      <HienDanG2 />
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
              itemListElement: theSapXep.map((x, i) => ({
                "@type": "ListItem",
                position: (trang - 1) * MOI_TRANG + i + 1,
                name: x.ten,
                url: absolute(duongDanChuan(x.slug)),
              })),
            },
          },
        ]}
      />
      {/* data-khoi-dau: khối đầu trang nhận thanh menu (QUY-UOC-KHOI-DAU.md); mẫu g2-san-pham.html: băng chữ trái, ba ảnh thiết bị phải. */}
      <section className="khoi trang dau-sang" data-khoi-dau="" aria-labelledby="t">
        <div className="bang">
          <div className="bang-chu">
            <nav className="duong" aria-label="Đường dẫn">
              <Link href="/" prefetch={false}>
                Trang chủ
              </Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Sản phẩm</span>
            </nav>
            <h1 id="t">Thiết bị cho màn LED và sân khấu</h1>
            <p className="bang-phu">Bộ xử lý · Linh kiện màn LED · Đèn · Hiệu ứng</p>
          </div>
          <div className="bang-anh" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh nhỏ trong public/, giữ trọn hình thiết bị */}
            <img src="/images/g2/nhom/den-san-khau.webp" alt="" className="a1" width={640} height={640} decoding="async" />
            {/* eslint-disable-next-line @next/next/no-img-element -- như trên */}
            <img src="/images/g2/nhom/bo-xu-ly.webp" alt="" className="a2" width={640} height={640} decoding="async" />
            {/* eslint-disable-next-line @next/next/no-img-element -- như trên */}
            <img src="/images/g2/nhom/hieu-ung.webp" alt="" className="a3" width={640} height={640} decoding="async" />
          </div>
        </div>
      </section>

      <DaiLogoG2 />

      <section className="khoi sang than-sp" id="san-pham" aria-labelledby="ds-t">
        <h2 id="ds-t" className="an-chu">
          {nhomChon?.nhan ?? "Tất cả sản phẩm"}
        </h2>
        <BoLocCot
          t={r.t}
          nhom={r.nhom}
          hang={r.hang}
          moiTruong={r.moiTruong}
          buoc={r.buoc}
          thongSo={r.thongSo}
          thongSoTron={r.thongSoTron}
          ghiChuTT={r.ghiChuTT}
          chip={r.chip}
          soKq={r.kq.length}
          zaloUrl={lh.zaloUrl}
          loiTat={<GoiYGiaiPhapG2 cay={cay} nhom={t.nhom} coLoc={coLocNhieu(t)} />}
          phanTrang={<PhanTrangG2 trang={trang} soTrang={soTrang} lienKet={lk} />}
        >
          {theSapXep.map((x, i) => (
            <TheSpG2 key={x.id} sp={x} som={i < 4} chiSo={i} phu={dongPhu.get(String(x.id)) ?? undefined} />
          ))}
        </BoLocCot>
      </section>
    </main>
  );
}
