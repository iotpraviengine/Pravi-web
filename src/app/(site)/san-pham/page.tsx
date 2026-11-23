import type { Metadata } from "next";
import Link from "next/link";

import { BoLocSanPham } from "@/components/BoLocSanPham";
import { JsonLd } from "@/components/JsonLd";
import { laySanPhamCongKhai, layPayload, TheSanPham } from "@/components/mau-trang/chung";
import { chuoiLoc, coLoc, docThamSo, sapXep, tinhBoLoc } from "@/lib/boLocSanPham";
import { docDuLieuLoc } from "@/lib/boLocMayChu";
import s from "@/components/mau-trang/mau-trang.module.css";
import { demSanPham, docCayNhom } from "@/lib/cayNhom";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { MOI_TRANG, tongSoTrang } from "@/lib/phanTrang";
import { absolute, siteUrl } from "@/lib/site";
import { ANH_NHOM } from "@/lib/anhNhom";
import { chuCau } from "@/lib/chuCau";

import k from "./san-pham.module.css";

/**
 * /san-pham/ (T100, T105 — FR-017, FR-018): tuyến cố định kế nhiệm trang WordPress /san-pham/ (trang:9).
 * Khung "Trang tổng mục" của sườn: giới thiệu mục → nhóm lớn theo LOẠI THIẾT BỊ, mỗi nhóm kèm các hub → nhận báo giá.
 * Hãng nằm ở /thuong-hieu/, ứng dụng ở /giai-phap/.
 * Bộ lọc (T079, FR-013): ?nhom=&hang=&moiTruong=&buoc=&trang= — form GET, chạy khi tắt JavaScript. Trang có bộ lọc KHÔNG cho
 * Google lập chỉ mục (sườn: noindex trang lọc), canonical luôn về /san-pham/.
 */
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const MO_TA = "Màn hình LED, bộ xử lý hình ảnh, linh kiện màn LED, đèn sân khấu, thiết bị hiệu ứng và vật tư SKV Lighting cung cấp, chia theo loại thiết bị.";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const loc = coLoc(docThamSo(await searchParams));
  return {
    title: loc ? "Lọc sản phẩm" : "Sản phẩm",
    description: MO_TA,
    // P7-07: trang lọc chỉ noindex, không kèm canonical trỏ trang khác (hai tín hiệu mâu thuẫn).
    ...(loc ? { robots: { index: false, follow: true } } : { alternates: { canonical: `${siteUrl}/san-pham/` } }),
    other: { "skv:id": "tuyen-co-dinh:san-pham" },
  };
}

export const instant = false;

export default async function SanPhamPage({ searchParams }: Props) {
  const t0 = docThamSo(await searchParams);
  const payload = await layPayload();
  const cay = await docCayNhom(payload);
  // Bộ lọc (làm lại 23/11, src/lib/boLocSanPham.ts): mọi sản phẩm đã xuất bản, lọc và đếm trong bộ nhớ; tham số lạ hoặc không
  // còn khớp bị bỏ (P7-08), ô chỉ hiện khi hữu ích cho nhóm đang chọn.
  const { ds, nc } = await docDuLieuLoc(cay, null);
  const bl = tinhBoLoc(ds, t0, nc);
  const t = bl.t;
  const dangLoc = coLoc(t);
  // Kết quả: hãng chính trước (thứ tự hãng như ô Hãng), rồi theo nhóm, tên.
  const kq = dangLoc ? sapXep(bl.kq, nc) : [];
  const soTrangLoc = tongSoTrang(kq.length);
  const idsTrang = kq.slice((t.trang - 1) * MOI_TRANG, t.trang * MOI_TRANG).map((x) => x.id);
  const theTrang = idsTrang.length ? (await laySanPhamCongKhai({ id: { in: idsTrang } }, MOI_TRANG, 1)).docs : [];
  const theoId = new Map(theTrang.map((x) => [Number(x.id), x]));
  const theSapXep = idsTrang.map((i) => theoId.get(i)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const lon = coLoc(t) ? [] : await Promise.all(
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

      <BoLocSanPham goc="/san-pham/" t={t} truong={bl.truong} chip={bl.chip} soKq={kq.length} boDi={bl.boDi} phu={soTrangLoc > 1 ? `trang ${t.trang}/${soTrangLoc}` : undefined}>
      {dangLoc ? (
        <section className={s.khoi} aria-labelledby="kq-loc">
          <h2 id="kq-loc" className={k.tieuDe}>
            Kết quả lọc
          </h2>
          {theSapXep.length ? (
            <div className={s.luoi}>
              {theSapXep.map((x) => (
                <TheSanPham key={x.id} sp={x} />
              ))}
            </div>
          ) : kq.length ? (
            <p>
              Trang này không có sản phẩm. <a href={`/san-pham/${chuoiLoc({ ...t, trang: 1 })}`}>Về trang đầu của kết quả</a>.
            </p>
          ) : null}
          {soTrangLoc > 1 ? (
            <nav className={s.phanTrang} aria-label="Phân trang kết quả lọc">
              {t.trang > 1 && t.trang <= soTrangLoc ? (
                <a href={`/san-pham/${chuoiLoc({ ...t, trang: t.trang - 1 })}`} rel="prev">
                  ← Trang trước
                </a>
              ) : null}
              <ol>
                {Array.from({ length: soTrangLoc }, (_, i) => i + 1).map((n) => (
                  <li key={n}>
                    {n === t.trang ? (
                      <span aria-current="page">{n}</span>
                    ) : (
                      <a href={`/san-pham/${chuoiLoc({ ...t, trang: n })}`} aria-label={`Trang ${n}`}>
                        {n}
                      </a>
                    )}
                  </li>
                ))}
              </ol>
              {t.trang < soTrangLoc ? (
                <a href={`/san-pham/${chuoiLoc({ ...t, trang: t.trang + 1 })}`} rel="next">
                  Trang sau →
                </a>
              ) : null}
            </nav>
          ) : null}
        </section>
      ) : null}

      {/* Thiết kế lại 23/11: ảnh thiết bị + tên nhóm làm trọng tâm. Lưới 12 cột, hàng so le 7/5 – 5/7 – 7/5: nhóm có nhiều
          nhóm con nằm ô rộng (danh sách hai cột) để hai ô trong một hàng có lượng nội dung tương đương, không ô nào trống. */}
      <ul className={k.danhMuc} aria-label="Nhóm sản phẩm" hidden={dangLoc}>
        {nhomLon.map((n, i) => {
          const a = ANH_NHOM[n.slug];
          const rong = i % 4 === 0 || i % 4 === 3;
          const id = `nhom-${n.slug}`;
          return (
            <li key={n.id} className={`${k.the} ${rong ? k.theRong : k.theHep}`}>
              <a href={duongDanChuan(n.slug)} className={`${k.anh} ${a?.kieu === "vat" ? k.anhVat : ""}`} tabIndex={-1} aria-hidden="true">
                {a ? (
                  // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh trong public/, cỡ đã biết
                  <img src={a.src} width={a.w} height={a.h} alt="" loading={i < 2 ? "eager" : "lazy"} decoding="async" style={a.viTri ? { objectPosition: a.viTri } : undefined} />
                ) : (
                  <span className={k.chuaAnh}>{n.ten}</span>
                )}
              </a>
              <div className={k.than}>
                <div className={k.dauThe}>
                  <h2 id={id} className={k.tenNhom}>
                    <a href={duongDanChuan(n.slug)}>{n.ten}</a>
                  </h2>
                  <p className={k.dem}>{dinhDangSo(n.so)} sản phẩm</p>
                </div>
                {n.hub.length ? (
                  <ul className={`${k.dsCon} ${n.hub.length > 3 ? k.dsConHaiCot : ""}`} aria-label={`Nhóm nhỏ của ${n.ten}`}>
                    {n.hub.map((c) => (
                      <li key={c.id}>
                        <a href={duongDanChuan(c.slug)}>
                          <span className={k.tenCon}>{chuCau(c.ten)}</span>
                          <span className={k.soCon}>{dinhDangSo(c.so)}</span>
                          <svg viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M6 3.5 10.5 8 6 12.5" />
                          </svg>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <a className={k.xemHet} href={duongDanChuan(n.slug)} aria-describedby={id}>
                  Xem tất cả {dinhDangSo(n.so)} sản phẩm
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 8h9.5M8.5 4 12.5 8l-4 4" />
                  </svg>
                </a>
              </div>
            </li>
          );
        })}
      </ul>
      </BoLocSanPham>

      <section className={k.cuoi} aria-label="Nhận báo giá">
        <p>
          <strong>Chưa chắc chọn thiết bị nào?</strong> Gửi nhu cầu, SKV tư vấn cấu hình và báo giá.
        </p>
        <Link className="btn btn-primary" href="/bao-gia/?nguon=san-pham">
          Nhận báo giá
        </Link>
      </section>
    </main>
  );
}
