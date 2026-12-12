/* eslint-disable @next/next/no-img-element -- ảnh tĩnh trong public/ (như các trang con), không qua next/image */
import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";

import { JsonLd } from "@/components/JsonLd";
import { AnhWp, KHUNG_THE, NGUONG_THE } from "@/components/AnhWp";
import { coDauSkvLighting } from "@/components/khung-hub/TheKhung";
import { idCua, layBaiCongKhai, layPayload, ngayVN } from "@/components/mau-trang/chung";
import { dichCongTrinh, nhanKhongGian, type CongTrinhCongKhai } from "@/components/mau-trang/TrangCongTrinh";
import { CONG_TRINH_MAC_DINH, type TrangChuDuLieu } from "@/globals/TrangChu";
import { demSanPham, docCayNhom } from "@/lib/cayNhom";
import { duongDanChuan, khoaTra } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { nutToChuc, nutWebsite } from "@/lib/duLieuCauTruc";
import { docLienHe } from "@/lib/lienHe";
import { NHOM_AN } from "@/lib/nhomAn";
import { tag } from "@/lib/revalidate";
import { laTuyenCoDinhDaDung } from "@/lib/tuyenDanhRieng";

import "@/app/(site)/g2/trang-chu.css";

import { AnhChay, type AnhChayMuc } from "./AnhChay";
import { HieuUngTrangChu } from "./HieuUngTrangChu";
import { KhongGianChon } from "./KhongGianChon";

/**
 * Thân trang chủ (tách khỏi src/app/(site)/page.tsx 27/11) — bản thử 2 đã duyệt (26/11, public/images/mau/thu2/trang-chu.html), nằm trong khung chung của trang con (đầu
 * trang, chân trang sáng). Dữ liệu:
 * - đầu trang: ảnh công trình cố định (HeroCongTrinh, người dùng duyệt 27/11) — trường video/anhDau của global TrangChu tạm không dùng;
 * - không gian: số công trình thật theo CongTrinh.loaiKhongGian, ô dẫn tới trang giải pháp đang sống (không có thì /giai-phap/);
 * - công trình: global TrangChu.congTrinh (ảnh + đường dẫn), tên và loại không gian lấy từ bản ghi CongTrinh;
 * - thiết bị: nhóm sản phẩm loại thiết bị + số sản phẩm đã xuất bản (như /san-pham/);
 * - hãng: ThuongHieu `hienTrangChu`; kiến thức: 3 bài mới nhất (trừ bài dự án, sự kiện, tin nội bộ); Zalo: global LienHe.
 * Phần nào không có dữ liệu thì không hiện. Không có nút báo giá hay nút số điện thoại (người dùng 25/11).
 */
/** Ô không gian của bản thử: nhãn, ảnh cắt tay, trang giải pháp ứng viên (ô dẫn tới trang đầu tiên đang sống). 09/12: Trường học,
 * Thể thao, Nhà hàng–tiệc cưới dẫn tới trang giải pháp theo không gian mới (src/lib/heThongKhongGian.ts). */
const KHONG_GIAN: { loai: string; ten: string; anh: string; w: number; h: number; dich: string[] }[] = [
  { loai: "hoi-truong", ten: "Hội trường", anh: "/trang-chu/khong-gian-g2/hoi-truong.webp", w: 800, h: 600, dich: ["/man-hinh-led-hoi-truong/", "/giai-phap-man-hinh-led-hoi-truong/"] },
  { loai: "phong-hop", ten: "Phòng họp", anh: "/trang-chu/khong-gian-g2/phong-hop.webp", w: 960, h: 540, dich: ["/man-hinh-led-phong-hop/"] },
  { loai: "san-khau-su-kien", ten: "Sân khấu, sự kiện", anh: "/trang-chu/khong-gian-g2/san-khau-su-kien.webp", w: 800, h: 534, dich: ["/man-hinh-led-su-kien/", "/man-hinh-led-san-khau/"] },
  { loai: "tiec-cuoi-nha-hang", ten: "Nhà hàng, tiệc cưới", anh: "/trang-chu/khong-gian-g2/nha-hang.webp", w: 800, h: 450, dich: ["/man-hinh-led-nha-hang-tiec-cuoi/"] },
  { loai: "truong-hoc-co-quan", ten: "Trường học, cơ quan", anh: "/trang-chu/khong-gian-g2/truong-hoc.webp", w: 800, h: 600, dich: ["/man-hinh-led-truong-hoc/", "/giai-phap-man-hinh-led-truong-hoc/"] },
  { loai: "quang-cao-ngoai-troi", ten: "Quảng cáo ngoài trời", anh: "/trang-chu/khong-gian-g2/quang-cao.webp", w: 809, h: 609, dich: ["/man-hinh-led-quang-cao/"] },
  { loai: "the-thao-cong-cong", ten: "Thể thao, công cộng", anh: "/trang-chu/khong-gian-g2/the-thao.webp", w: 800, h: 450, dich: ["/man-hinh-led-the-thao-cong-cong/", "/giai-phap-man-hinh-led-san-van-dong/"] },
];

/**
 * Ảnh ô nhóm thiết bị (02/12, Mạnh: "mỗi mục đưa 1 hình ảnh sản phẩm mẫu"): mỗi nhóm một sản phẩm thật SKV bán, ảnh chụp riêng
 * sản phẩm nền trắng lấy từ ảnh sản phẩm trên web (đã bỏ logo chữ góc ảnh, canh giữa khung vuông) — public/trang-chu/nhom/.
 * Màn hình LED: BOE BYH015V1 P1.5; bộ xử lý: PIXELHUE P20; linh kiện: card nhận NovaStar A10s Pro; đèn: Moving Head Beam 350W;
 * hiệu ứng: DJPOWER H-IP3000; vật tư: dung dịch khói DJPOWER PRO-C.
 */
const ANH_NHOM: Record<string, { src: string; ten: string }> = {
  "man-hinh-led": { src: "/trang-chu/nhom/man-hinh-led.webp", ten: "Cabin LED BOE BYH015V1 P1.5" },
  "bo-xu-ly-hinh-anh-va-dieu-khien": { src: "/trang-chu/nhom/bo-xu-ly.webp", ten: "Bộ xử lý PIXELHUE P20" },
  "phu-kien-man-led": { src: "/trang-chu/nhom/linh-kien.webp", ten: "Card nhận NovaStar A10s Pro" },
  "den-san-khau": { src: "/trang-chu/nhom/den-san-khau.webp", ten: "Đèn Moving Head Beam 350W" },
  "thiet-bi-hieu-ung-san-khau": { src: "/trang-chu/nhom/hieu-ung.webp", ten: "Máy phun khói DJPOWER H-IP3000" },
  "thiet-bi-phu-tro": { src: "/trang-chu/nhom/vat-tu.webp", ten: "Dung dịch tạo khói DJPOWER PRO-C" },
};

/** Logo nền sáng có sẵn trong public (khi hãng chưa tải logo nền sáng lên CMS). T087 (08/12): bản webp thu nhỏ public/images/menu/logo-sang/
 * như dải logo /san-pham/ (rà soát 07/12 mục 8) thay PNG gốc *-light.png (~420 KB cả dải → ~80 KB); cỡ hiển thị không đổi (≤ 160×40 px). */
const LOGO_SANG = new Set(["boe", "djpower", "filmbase", "g-energy", "gloshine", "ledman", "magnimage", "muxwave", "novastar", "pixelhue", "yellow-river"]);

/** Không dùng đơn vị lực lượng vũ trang, cơ quan nhà nước làm dự án tiêu biểu trên trang chủ (Mạnh 12/12). */
const CT_LOAI = /quoc-phong|bo-y-te|hoc-vien-quoc|quan-doi|cong-an|bo-doi|luc-luong/i;

type HangTC = { id: number; ten: string; slug: string; vaiTro?: string | null; logoNenSang?: { url?: string | null } | number | null };
type CtTC = CongTrinhCongKhai & { ngay?: string | null };

const khoa = (u: string) => {
  try {
    return khoaTra(new URL(u, "http://x").pathname);
  } catch {
    return null;
  }
};
const namCua = (ct: CtTC) => ct.nam ?? (ct.ngay ? new Date(ct.ngay).getUTCFullYear() : null);

export async function TrangChuDayDu() {
  await connection();
  return <ThanTrangChu {...(await docDuLieuTrangChu())} />;
}

/**
 * Dữ liệu trang chủ có bộ nhớ đệm (T087, 08/12): trước đây mỗi lượt tải chạy 5 lượt truy vấn nối tiếp + 6 phép đếm sản phẩm
 * (TTFB ~1,2 s trên moi, LCP mô phỏng 4G 3,6 s). Làm mới khi nội dung đổi — mọi lần lưu sản phẩm/bài/nhóm/công trình/trang và
 * hãng gọi `lamMoi(tag.timKiem)` (hết hạn ngay), global Trang chủ/Liên hệ có tag riêng — và tối đa vài phút (cacheLife).
 */
async function docDuLieuTrangChu() {
  "use cache";
  cacheTag(tag.timKiem, tag.global("trang-chu"), tag.global("lien-he"));
  cacheLife("minutes");
  const payload = await layPayload();
  const [tc, lh, hangR, ctR, cay, tinR] = await Promise.all([
    payload.findGlobal({ slug: "trang-chu", depth: 0 }) as Promise<unknown> as Promise<TrangChuDuLieu>,
    docLienHe(),
    payload.find({ collection: "thuong-hieu", where: { hienTrangChu: { equals: true } }, sort: ["thuTu", "ten"], limit: 24, depth: 1, overrideAccess: false }),
    payload.find({
      collection: "cong-trinh",
      limit: 0,
      pagination: false,
      depth: 0,
      overrideAccess: false,
      select: { ten: true, loaiKhongGian: true, nam: true, ngay: true, slug: true, baiViet: true },
    }),
    docCayNhom(payload),
    // Tin mới: 3 bài mới nhất, trừ bài dự án và tin nội bộ (dự án đã có khối riêng).
    layBaiCongKhai({ loaiBai: { not_in: ["du-an", "noi-bo"] } }, 3),
  ]);
  const tin = tinR.docs.map((b) => ({ id: b.id, tieuDe: b.tieuDe.trim(), slug: b.slug, ngayDang: b.ngayDang ?? null, anh: b.anhDaiDien && typeof b.anhDaiDien === "object" ? ((b.anhDaiDien as { url?: string | null }).url ?? null) : null }));
  const tatCaCt = ctR.docs as unknown as CtTC[];

  // Bài dự án gắn với công trình: chỉ trỏ tới khi bài đang xuất bản (quyền khách) — như /cong-trinh/.
  const idsBaiCt = tatCaCt.map((c) => idCua(c.baiViet as never)).filter((x): x is number | string => x !== null && x !== undefined);
  const baiCtR = idsBaiCt.length
    ? await payload.find({ collection: "bai-viet", where: { id: { in: idsBaiCt } }, limit: idsBaiCt.length, depth: 0, overrideAccess: false, select: { slug: true } })
    : null;
  const baiSong = new Map(((baiCtR?.docs ?? []) as unknown as { id: number | string; slug: string }[]).map((b) => [String(b.id), b.slug]));
  const ctTheoKhoa = new Map<string, CtTC>();
  for (const c of tatCaCt) {
    const d = dichCongTrinh(c, baiSong);
    const k = d ? khoa(d) : null;
    if (k && !ctTheoKhoa.has(k)) ctTheoKhoa.set(k, c);
  }

  // Liên kết chỉ hiện khi đích đang sống (tuyến cố định đã dựng hoặc có trong bảng Đường dẫn) — như trang chủ cũ (Codex P4-15).
  const ungVien = ["/giai-phap/", "/thuong-hieu/", "/gioi-thieu/", ...KHONG_GIAN.flatMap((k) => k.dich), ...(hangR.docs as unknown as HangTC[]).map((h) => `/${h.slug}/`)].map(khoa).filter((k): k is string => k !== null);
  const song = new Set<string>(ungVien.filter(laTuyenCoDinhDaDung));
  const ddR = await payload.find({ collection: "duong-dan", where: { slug: { in: [...new Set(ungVien)] } }, limit: 200, depth: 0, overrideAccess: true, select: { slug: true } });
  for (const d of ddR.docs as unknown as { slug: string }[]) song.add(d.slug);
  const lk = (u: string) => {
    const k = khoa(u);
    return k !== null && song.has(k) ? duongDanChuan(k) : null;
  };
  const lkGiaiPhap = lk("/giai-phap/");

  // 2 · Không gian: số công trình thật theo loại không gian.
  const demKg = new Map<string, number>();
  for (const c of tatCaCt) if (c.loaiKhongGian) demKg.set(c.loaiKhongGian, (demKg.get(c.loaiKhongGian) ?? 0) + 1);
  // Không gian chưa có trang giải pháp (Nhà hàng, tiệc cưới): dẫn tới danh sách công trình, nơi có các công trình được đếm (rà 28/11).
  const khongGian = KHONG_GIAN.map((k) => ({ ...k, href: k.dich.map(lk).find(Boolean) ?? (demKg.get(k.loai) ? "/cong-trinh/" : lkGiaiPhap), so: demKg.get(k.loai) ?? 0 })).filter(
    (k): k is typeof k & { href: string } => Boolean(k.href),
  );

  // 3 · Công trình: mục của global có đường dẫn khớp một công trình đang xuất bản; không mục nào khớp → 6 mục mặc định.
  const ganCt = (ds: { anh: string; url?: string | null }[]) =>
    ds
      .map((m) => {
        const k = m.url ? khoa(m.url) : null;
        const ct = k ? ctTheoKhoa.get(k) : undefined;
        return ct && m.anh && !CT_LOAI.test(`${ct.ten} ${m.url} ${m.anh}`) ? { ct, anh: m.anh, href: duongDanChuan(k!) } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 4);
  const tuCms = ganCt(tc.congTrinh ?? []);
  const congTrinh = tuCms.length ? tuCms : ganCt(CONG_TRINH_MAC_DINH);

  // 4 · Thiết bị: nhóm lớn theo loại thiết bị, số sản phẩm đã xuất bản (cùng cách đếm với /san-pham/).
  const nhom = (
    await Promise.all(
      cay
        .con(null)
        // Ẩn nhóm trong NHOM_AN như menu và /san-pham/ (rà 03/12: trang chủ còn ô "Màn hình LED 21", tổng 536 ≠ 515).
        .filter((n) => n.loaiNhom === "loai-thiet-bi" && !NHOM_AN.has(n.slug))
        .map(async (n) => ({ ...n, so: await demSanPham(payload, cay, n.id) })),
    )
  ).filter((n) => n.so > 0);
  const tongSp = nhom.reduce((a, n) => a + n.so, 0);

  // 5 · Hãng: nhà phân phối chính thức lên trước, logo nền sáng (CMS, không thì logo có sẵn trong public).
  const hang = (hangR.docs as unknown as HangTC[])
    .map((h) => ({
      ten: h.ten,
      href: lk(`/${h.slug}/`),
      chinh: h.vaiTro === "nha-phan-phoi-chinh-thuc",
      logo: (h.logoNenSang && typeof h.logoNenSang === "object" ? h.logoNenSang.url : null) || (LOGO_SANG.has(h.slug) ? `/images/menu/logo-sang/${h.slug}.webp` : null),
    }))
    .filter((h): h is { ten: string; href: string | null; chinh: boolean; logo: string } => Boolean(h.logo))
    .sort((a, b) => Number(b.chinh) - Number(a.chinh));
  const lkThuongHieu = lk("/thuong-hieu/");
  const lkGioiThieu = lk("/gioi-thieu/");

  return { lh, khongGian, lkGiaiPhap, congTrinh, soCongTrinh: tatCaCt.length, nhom, tongSp, hang, lkThuongHieu, lkGioiThieu, tin };
}

const Mui = () => (
  <svg className="mui" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

/** Nút Zalo trong nội dung: mở hộp liên hệ của nút nổi (#hop-zalo), dáng và chấm Zalo như mẫu. */
const NutZalo = () => (
  <button type="button" className="nut-zalo" popoverTarget="hop-zalo">
    <span className="cham-zalo" aria-hidden="true">
      Zalo
    </span>
    Nhắn Zalo cho SKV
  </button>
);

/** Nút viền (mẫu .nut-vien) dẫn tới trang trong web. */
const NutVien = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link className="nut-vien" href={href} prefetch={false}>
    {children} <Mui />
  </Link>
);

/** Logo SKV gắn góc trên trái ảnh thẻ (mẫu g2-khuon.js). Vị trí theo phần ảnh thật do HieuUngTrangChu đặt. */
const LogoKhuon = () => (
  <span className="khuon-logo" aria-hidden="true">
    <img src="/images/brand/skv-logo-chinh-thuc.svg" alt="" />
  </span>
);

/** Chữ trên dải khuôn của thẻ Dự án: loại không gian (to), cấu hình màn lấy từ tên (P3 indoor…), nơi lắp đặt, năm — chỉ dùng chữ có sẵn (như g2-khuon.js). */
function daiDuAn(ten: string, kg: string | null, nam: number | null) {
  const p = ten.match(/P\d+(?:\.\d+)?(?:\s+(?:indoor|outdoor))?/i);
  const phan = (ten.split(/ tại /i)[1] || "")
    .trim()
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  const chon = (phan[0] || "").replace(/^(khu đô thị|nhà hàng)\s+/i, "").replace(/\s+huyện\s+/i, " ");
  return {
    kt: nam ? `SKV Group · ${nam}` : "SKV Group",
    dong1: kg || "Dự án",
    ts: p ? `Màn LED ${p[0]}` : "Màn hình LED",
    dia: phan.length > 1 ? `${chon} · ${phan[phan.length - 1]}` : chon,
  };
}

function TheDuAn({ ct, anh, href }: Awaited<ReturnType<typeof docDuLieuTrangChu>>["congTrinh"][number]) {
  const kg = nhanKhongGian(ct.loaiKhongGian);
  const nam = namCua(ct);
  const d = daiDuAn(ct.ten, kg, nam);
  const cum = d.dong1.includes(",") ? d.dong1.split(/,\s*/) : null;
  return (
    <a className="the" data-hien="" href={href}>
      <div className="khung">
        <img src={anh} alt={ct.ten} loading="lazy" decoding="async" width={1280} height={720} />
        {coDauSkvLighting(anh) ? null : <LogoKhuon />}
        <div className="khuon-dai" aria-hidden="true">
          <i className="kt">{d.kt}</i>
          <span className="lon">
            <span className="lon-chu">
              {cum
                ? cum.map((c, i) => (
                    <span key={c}>
                      {i ? ", " : null}
                      <span className="cum">{c}</span>
                    </span>
                  ))
                : d.dong1}
            </span>
          </span>
          <span className="ts">{d.ts}</span>
          {d.dia ? <span className="dia">{d.dia}</span> : null}
        </div>
      </div>
      <div className="chu">
        {kg || nam ? (
          <p className="nhan-da chi-dt">
            <span className="kg-dt">
              {kg}
              {kg && nam ? "\u00a0·\u00a0" : null}
            </span>
            {nam || ""}
          </p>
        ) : null}
        <h3>{ct.ten}</h3>
      </div>
    </a>
  );
}

function ThanTrangChu({ lh, khongGian, congTrinh, soCongTrinh, nhom, tongSp, hang, lkThuongHieu, lkGioiThieu, tin }: Awaited<ReturnType<typeof docDuLieuTrangChu>>) {
  // Ảnh chạy ở khối mở đầu: đúng hai ảnh của mẫu (ảnh thật công trình SKV, public/g2/anh/hero/).
  const anhChay: AnhChayMuc[] = [
    { src: "/trang-chu/g2/hero/cuon-poster.webp", alt: "Màn hình LED BOE GOB P1.25 trong phòng họp lớn tại Bắc Ninh do SKV lắp đặt", chu: "Phòng họp lớn · BOE GOB P1.25 · Bắc Ninh" },
    { src: "/trang-chu/g2/hero/sanh-tiec-my-hanh.jpg", alt: "Màn hình LED P4 trong sảnh tiệc nhà hàng Mỹ Hạnh Garden, Hòa Bình", chu: "Sảnh tiệc · LED P4 · Mỹ Hạnh Garden, Hòa Bình" },
  ];
  const novastar = hang.find((h) => /novastar/i.test(h.ten) && h.href);
  return (
    <main data-trang="chu">
      <JsonLd nodes={[nutToChuc(lh), nutWebsite()]} />
      <HieuUngTrangChu />

      {/* 1 · Khối mở đầu: chữ trái, ảnh công trình chạy phải. Đầu trang (logo, menu, tìm) do khung chung đặt vào khối này (data-khoi-dau). */}
      <section className="khoi mo-dau" aria-labelledby="tieu-de" data-khoi-dau="mo-dau">
        <div className="mo-luoi">
          <div className="mo-chu">
            <h1 id="tieu-de">
              Thiết bị cho <em>màn LED</em> và sân khấu
            </h1>
            <p className="phu">Nhà phân phối chính hãng NovaStar và BOE. Tư vấn, cung cấp, lắp đặt tận nơi cho hội trường, phòng họp, sân khấu.</p>
            <div className="hanh-dong">
              <NutZalo />
              <a className="nut-vien" href="#da">
                Xem công trình đã làm <Mui />
              </a>
            </div>
          </div>
          <AnhChay anh={anhChay} />
        </div>
      </section>

      {/* 2 · Giới thiệu: một câu lớn + hàng số liệu thật */}
      <section className="muc gioi-thieu" aria-labelledby="ve" data-tho="tren duoi" data-trong="">
        <div className="tren">
          <div data-hien="">
            <p className="nhan" id="ve">
              Về SKV
            </p>
            <p className="cau">
              SKV vừa cung cấp thiết bị, vừa tính cấu hình và lắp đặt. <span>Một đầu mối từ lúc nhận mặt bằng tới khi màn sáng.</span>
            </p>
            {lkGioiThieu ? (
              <Link className="lien-chu" href={lkGioiThieu} prefetch={false}>
                Giới thiệu SKV <Mui />
              </Link>
            ) : null}
          </div>
          <figure data-hien="" style={{ "--i": 1 } as React.CSSProperties}>
            <img src="/trang-chu/g2/v2/thi-cong.webp" alt="Kỹ thuật SKV lắp module màn hình LED" loading="lazy" decoding="async" />
          </figure>
        </div>
        <nav className="so-lieu" aria-label="Đi nhanh tới" data-hien="" style={{ "--i": 2 } as React.CSSProperties}>
          <a href="#da">
            <b>
              <i data-dem={soCongTrinh}>{soCongTrinh}</i> <Mui />
            </b>
            <span>dự án SKV đã bàn giao: hội trường, phòng họp, nhà hàng, nhà thi đấu</span>
          </a>
          <a href="#sp">
            <b>
              <i data-dem={tongSp}>{tongSp}</i> <Mui />
            </b>
            <span>sản phẩm trong {nhom.length} nhóm thiết bị, thông số theo tài liệu hãng</span>
          </a>
          <a href="#th">
            <b>
              <i data-dem={hang.length}>{hang.length}</i> <Mui />
            </b>
            <span>thương hiệu, trong đó NovaStar và BOE phân phối chính hãng</span>
          </a>
        </nav>
      </section>

      {/* 3 · Không gian: danh sách trái, ảnh đổi theo bên phải (mẫu .khong-gian) */}
      {khongGian.length ? (
        <section className="khoi khong-gian" aria-labelledby="gp">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Giải pháp</p>
              <h2 id="gp">Bạn cần màn LED cho không gian nào?</h2>
            </div>
            <p className="dan">Mỗi không gian một cách chọn màn, đèn và bộ xử lý. Bắt đầu từ công trình giống của bạn.</p>
          </div>
          <KhongGianChon ds={khongGian} />
        </section>
      ) : null}

      {/* 4 · Dự án */}
      {congTrinh.length ? (
        <section className="muc" aria-labelledby="da" data-tho="tren" data-trong="">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Dự án</p>
              <h2 id="da">Công trình giống của bạn, SKV đã bàn giao</h2>
              <p className="dan">Ảnh chụp tại công trình do SKV thi công.</p>
            </div>
            <NutVien href="/cong-trinh/">Xem tất cả {soCongTrinh} dự án</NutVien>
          </div>
          <div className="luoi-the bon">
            {congTrinh.map((c) => (
              <TheDuAn key={c.ct.id} {...c} />
            ))}
          </div>
        </section>
      ) : null}

      {/* 5 · Cách làm việc: ảnh thi công + 4 bước */}
      <section className="muc cach-lam" aria-labelledby="cl" data-trong="">
        <figure className="anh" data-hien="">
          <img src="/trang-chu/g2/cong-trinh/my-dinh-1.webp" alt="Màn hình LED SKV lắp trong sảnh chờ, công trình đã bàn giao" width={800} height={600} loading="lazy" decoding="async" />
        </figure>
        <div data-hien="" style={{ "--i": 1 } as React.CSSProperties}>
          <p className="nhan">Từ mặt bằng tới màn sáng</p>
          <h2 id="cl">Công trình nào cũng đi qua 4 bước</h2>
          <ol className="buoc">
            <li>
              <div>
                <h3>Gửi kích thước, mặt bằng</h3>
                <p>
                  Nhắn Zalo ảnh vị trí lắp, kích thước tường và khoảng cách người xem. <a className="lien-chu-nho" href="#lh">Cần gửi những gì?</a>
                </p>
              </div>
            </li>
            <li>
              <div>
                <h3>Đề xuất cấu hình</h3>
                <p>Kỹ thuật SKV chọn màn, bộ xử lý, đèn hợp với không gian và ngân sách.</p>
              </div>
            </li>
            <li>
              <div>
                <h3>Cung cấp thiết bị chính hãng</h3>
                <p>Hàng chính hãng từ các hãng SKV phân phối, nguồn gốc rõ ràng.</p>
              </div>
            </li>
            <li>
              <div>
                <h3>Lắp đặt, hỗ trợ tận nơi</h3>
                <p>Đội kỹ thuật SKV thi công và hỗ trợ kỹ thuật tại công trình.</p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      {/* 6 · Nhóm sản phẩm */}
      {nhom.length ? (
        <section className="muc" aria-labelledby="sp" data-trong="">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Sản phẩm</p>
              <h2 id="sp">Thiết bị dùng trong các công trình trên</h2>
              <p className="dan">Cần mua riêng thiết bị? Chọn theo {nhom.length} nhóm, thông số lấy từ tài liệu hãng.</p>
            </div>
            <NutVien href="/san-pham/">Tất cả sản phẩm</NutVien>
          </div>
          <div className={`luoi-the ${nhom.length === 5 ? "nam-nhom" : ""}`}>
            {nhom.map((n, i) => (
              <a key={n.id} className="the vuong" data-hien="" style={{ "--i": i } as React.CSSProperties} href={`/${n.slug}/`}>
                <div className="khung">{ANH_NHOM[n.slug] ? <img src={ANH_NHOM[n.slug].src} alt={ANH_NHOM[n.slug].ten} loading="lazy" decoding="async" width={640} height={640} /> : null}</div>
                <div className="chu">
                  <p className="phu">{dinhDangSo(n.so)} sản phẩm</p>
                  <h3>{n.ten}</h3>
                </div>
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {/* 7 · Thương hiệu */}
      {hang.length ? (
        <section className="muc hang" id="thuong-hieu" aria-labelledby="th" data-trong="">
          <div data-hien="">
            <p className="nhan">Thương hiệu</p>
            <h2 id="th">{hang.length} thương hiệu SKV phân phối</h2>
            <p className="dan">
              NovaStar và BOE: SKV là nhà phân phối chính hãng
              {novastar ? (
                <>
                  {" "}
                  (<Link className="lien-chu-nho" href={novastar.href!} prefetch={false}>xem giấy chứng nhận NovaStar</Link>)
                </>
              ) : null}
              . Hàng của mọi hãng có nguồn gốc rõ ràng, bảo hành theo chính sách của hãng.
            </p>
            <NutVien href={lkThuongHieu ?? "/san-pham/"}>Xem sản phẩm theo hãng</NutVien>
          </div>
          <div data-hien="" style={{ "--i": 1 } as React.CSSProperties}>
            <div className="logo-hang muoi">
              {hang.map((h) => (
                <a key={h.ten} href={h.href ?? undefined} aria-label={`Thương hiệu ${h.ten}`}>
                  <img src={h.logo} alt={h.ten} loading="lazy" decoding="async" />
                </a>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 8 · Tin tức */}
      {tin.length ? (
        <section className="muc" aria-labelledby="tm" data-tho="duoi" data-trong="">
          <div className="dau-muc" data-hien="">
            <div>
              <p className="nhan">Tin tức</p>
              <h2 id="tm">Tin mới từ SKV</h2>
              <p className="dan">Hàng mới về, triển lãm và tin từ các hãng SKV phân phối.</p>
            </div>
            <NutVien href="/tin-tuc/">Tất cả tin</NutVien>
          </div>
          <div className="luoi-the tin-3">
            {tin.map((b, i) => (
              <a key={b.id} className="the the-tin" data-hien="" style={{ "--i": i } as React.CSSProperties} href={duongDanChuan(b.slug)}>
                <div className="khung">
                  {b.anh ? <AnhWp src={b.anh} alt={b.tieuDe} khung={KHUNG_THE} nguong={NGUONG_THE} sizes="(min-width: 1100px) 380px, (min-width: 641px) 45vw, 100vw" /> : null}
                  {coDauSkvLighting(b.anh) ? null : <LogoKhuon />}
                </div>
                <div className="chu">
                  {b.ngayDang ? <p className="phu">{ngayVN(b.ngayDang)}</p> : null}
                  <h3>{b.tieuDe}</h3>
                </div>
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {/* 9 · Liên hệ Zalo (khối trắng, không dùng khối đen) */}
      <section className="khoi trang lh-gon" aria-labelledby="lh">
        <div data-hien="">
          <p className="nhan">Nhắn Zalo cho SKV</p>
          <h2 id="lh">Gửi kích thước hoặc mặt bằng, SKV đề xuất cấu hình</h2>
          <p className="dan">Kỹ thuật SKV tính màn, bộ xử lý, đèn phù hợp ngân sách và gửi lại trong ngày làm việc.</p>
        </div>
        <div data-hien="" style={{ "--i": 1 } as React.CSSProperties}>
          <ol className="gui-gon">
            <li>Kích thước vị trí lắp, ảnh mặt bằng</li>
            <li>Loại không gian, khoảng cách người xem</li>
            <li>Ngân sách dự kiến</li>
          </ol>
          <NutZalo />
        </div>
      </section>
    </main>
  );
}
