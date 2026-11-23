import type { Metadata } from "next";
import Link from "next/link";

import { BoLocSanPham } from "@/components/BoLocSanPham";
import { JsonLd } from "@/components/JsonLd";
import { laySanPhamCongKhai, layPayload, TheSanPham } from "@/components/mau-trang/chung";
import { apLoc, chuoiLoc, coLoc, demLuaChon, docThamSo, type NguCanh, type SpLoc } from "@/lib/boLocSanPham";
import { suyBoLoc, type HangThongSo } from "@/lib/thongSoCongKhai";
import s from "@/components/mau-trang/mau-trang.module.css";
import { demSanPham, docCayNhom } from "@/lib/cayNhom";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { MOI_TRANG, tongSoTrang } from "@/lib/phanTrang";
import { absolute, siteUrl } from "@/lib/site";

import k from "./san-pham.module.css";

/**
 * /san-pham/ (T100, T105 — FR-017, FR-018): tuyến cố định kế nhiệm trang WordPress /san-pham/ (trang:9).
 * Khung "Trang tổng mục" của sườn: giới thiệu mục → nhóm lớn theo LOẠI THIẾT BỊ, mỗi nhóm kèm các hub → nhận báo giá.
 * Hãng nằm ở /thuong-hieu/, ứng dụng ở /giai-phap/.
 * Bộ lọc (T079, FR-013): ?nhom=&hang=&moiTruong=&buoc=&trang= — form GET, chạy khi tắt JavaScript. Trang có bộ lọc KHÔNG cho
 * Google lập chỉ mục (sườn: noindex trang lọc), canonical luôn về /san-pham/.
 */
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Ảnh đại diện từng nhóm lớn (theo slug): ảnh thật đã dùng trên trang chủ bản duyệt (công trình, sân khấu, máy) và một ảnh
 * cắt từ ảnh sản phẩm DJPOWER cho Vật tư tiêu hao (tạm, nên thay bằng ảnh chụp thật). `vat`: ảnh vật trên nền trắng, hiện
 * trọn (contain); `anh`: ảnh cảnh, phủ kín khung (cover). Nhóm mới chưa có ảnh thì hiện ô tên nhóm, không vỡ bố cục.
 */
const ANH_NHOM: Record<string, { src: string; w: number; h: number; kieu: "anh" | "vat"; viTri?: string }> = {
  "man-hinh-led": { src: "/trang-chu/hoi-truong-poster.webp", w: 1920, h: 1080, kieu: "anh", viTri: "50% 45%" },
  "bo-xu-ly-hinh-anh-va-dieu-khien": { src: "/trang-chu/q8.webp", w: 486, h: 321, kieu: "vat" },
  "phu-kien-man-led": { src: "/trang-chu/ct/7.webp", w: 560, h: 420, kieu: "anh", viTri: "50% 40%" },
  "den-san-khau": { src: "/trang-chu/san-khau.webp", w: 800, h: 600, kieu: "anh", viTri: "50% 22%" },
  "thiet-bi-hieu-ung-san-khau": { src: "/trang-chu/hieu-ung-poster.webp", w: 2360, h: 1080, kieu: "anh", viTri: "50% 50%" },
  "thiet-bi-phu-tro": { src: "/trang-chu/vat-tu-dung-dich.webp", w: 640, h: 560, kieu: "vat" },
};

/** Tên nhóm viết hoa mọi chữ ("Dung Dịch Tạo Khói", dữ liệu web cũ) → viết hoa chữ đầu như các nhóm khác; giữ từ viết tắt (LED, CO2). */
const chuCau = (t: string) => {
  const tu = t.split(" ");
  const hoaDau = (w: string) => /^\p{Lu}\p{Ll}+$/u.test(w);
  const moiChuHoa = tu.filter((w) => /\p{L}/u.test(w)).every((w) => hoaDau(w) || /^[\p{Lu}\d]+$/u.test(w));
  return tu.length > 1 && moiChuHoa && tu.filter(hoaDau).length > 1 ? tu.map((w, i) => (i > 0 && hoaDau(w) ? w.toLocaleLowerCase("vi") : w)).join(" ") : t;
};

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
  // Dữ liệu lọc: mọi sản phẩm đã xuất bản (quyền khách), chỉ các trường lọc; hãng có sản phẩm (trừ "chưa rõ hãng").
  const [spR, hangR] = await Promise.all([
    payload.find({
      collection: "san-pham",
      limit: 0,
      pagination: false,
      depth: 0,
      overrideAccess: false,
      context: { docBoLoc: true },
      select: { ten: true, nhomChinh: true, nhom: true, thuongHieu: true, boLoc: true },
    }),
    payload.find({ collection: "thuong-hieu", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { ten: true, slug: true }, sort: ["thuTu", "ten"] }), // hãng chính trước (sếp 21/11)
  ]);
  const ds = (spR.docs as unknown as SpLoc[]).map((x) => ({ ...x, id: Number(x.id) }));
  // P7-02: chỉ tin giá trị lọc sau khi suy lại từ thông số CÒN hợp lệ lúc đọc (hook thongSo của khách đã bỏ hàng hết nguồn).
  const coGiaTri = ds.filter((x) => x.boLoc?.trongNhaNgoaiTroi || x.boLoc?.buocDiemAnh);
  if (coGiaTri.length) {
    const r = await payload.find({ collection: "san-pham", where: { id: { in: coGiaTri.map((x) => x.id) } }, limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { thongSo: true, thuongHieu: true } });
    const moi = new Map((r.docs as unknown as { id: number; thongSo?: HangThongSo[] }[]).map((d) => [Number(d.id), suyBoLoc(d.thongSo)]));
    for (const x of coGiaTri) x.boLoc = moi.get(x.id) ?? null;
  }
  const coSp = new Set(ds.map((x) => (x.thuongHieu && typeof x.thuongHieu === "object" ? Number(x.thuongHieu.id) : Number(x.thuongHieu))));
  const hangTheoSlug = new Map(
    (hangR.docs as unknown as { id: number; ten: string; slug: string }[])
      .filter((h) => h.slug !== "chua-ro-hang" && coSp.has(Number(h.id)))
      .map((h) => [h.slug, { id: Number(h.id), ten: h.ten }] as const),
  );
  const nc: NguCanh = { cay, hangTheoSlug };
  // P7-08: nhóm, hãng không có trong danh sách (gõ tay, "chưa rõ hãng", hãng thử) → coi như không lọc theo nó.
  const nhomHopLe = (slug: string | null) => Boolean(slug && [...cay.theoId.values()].some((n) => n.slug === slug && cay.chuoiCha(n.id)[0]?.loaiNhom === "loai-thiet-bi"));
  const t = { ...t0, nhom: nhomHopLe(t0.nhom) ? t0.nhom : null, hang: t0.hang && hangTheoSlug.has(t0.hang) ? t0.hang : null };
  const luaChon = demLuaChon(ds, t, nc);
  const dangLoc = coLoc(t);
  // Kết quả: hãng chính trước (thứ tự hãng như danh sách hãng), rồi theo tên.
  const hangThu = new Map([...hangTheoSlug.values()].map((h, i) => [h.id, i]));
  const thuHang = (x: SpLoc) => hangThu.get(x.thuongHieu && typeof x.thuongHieu === "object" ? Number(x.thuongHieu.id) : Number(x.thuongHieu)) ?? hangThu.size;
  const kq = dangLoc ? apLoc(ds, t, nc).sort((a, b) => thuHang(a) - thuHang(b) || a.ten.localeCompare(b.ten, "vi") || a.id - b.id) : [];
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

      <BoLocSanPham t={t} luaChon={luaChon} />

      {dangLoc ? (
        <section className={s.khoi} aria-labelledby="kq-loc">
          <h2 id="kq-loc" className={k.tieuDe}>
            Kết quả lọc
          </h2>
          <p className="muted small" role="status" style={{ marginBottom: 16 }}>
            {kq.length ? `${dinhDangSo(kq.length)} sản phẩm` : "Không có sản phẩm nào thỏa cả các điều kiện đã chọn. Bỏ bớt một điều kiện hoặc gọi hotline để được tư vấn."}
            {soTrangLoc > 1 ? ` · trang ${t.trang}/${soTrangLoc}` : ""}
          </p>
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
