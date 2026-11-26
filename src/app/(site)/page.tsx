/* eslint-disable @next/next/no-img-element -- ảnh tĩnh trong public/ (như các trang con), không qua next/image */
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { AnhWp } from "@/components/AnhWp";
import { JsonLd } from "@/components/JsonLd";
import { idCua, layPayload, ngayVN, type TheBai } from "@/components/mau-trang/chung";
import { dichCongTrinh, nhanKhongGian, type CongTrinhCongKhai } from "@/components/mau-trang/TrangCongTrinh";
import { VideoDauTrang } from "@/components/trang-chu/VideoDauTrang";
import { CONG_TRINH_MAC_DINH, type TrangChuDuLieu } from "@/globals/TrangChu";
import { demSanPham, docCayNhom } from "@/lib/cayNhom";
import { duongDanChuan, khoaTra } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { nutToChuc, nutWebsite } from "@/lib/duLieuCauTruc";
import { docLienHe } from "@/lib/lienHe";
import { siteUrl } from "@/lib/site";
import { laTuyenCoDinhDaDung } from "@/lib/tuyenDanhRieng";

import s from "./trang-chu.module.css";

/**
 * Trang chủ — bản thử 2 đã duyệt (26/11, public/images/mau/thu2/trang-chu.html), nằm trong khung chung của trang con (đầu
 * trang, chân trang sáng). Dữ liệu:
 * - video/poster đầu trang: global TrangChu (video, videoDienThoai, anhDau);
 * - không gian: số công trình thật theo CongTrinh.loaiKhongGian, ô dẫn tới trang giải pháp đang sống (không có thì /giai-phap/);
 * - công trình: global TrangChu.congTrinh (ảnh + đường dẫn), tên và loại không gian lấy từ bản ghi CongTrinh;
 * - thiết bị: nhóm sản phẩm loại thiết bị + số sản phẩm đã xuất bản (như /san-pham/);
 * - hãng: ThuongHieu `hienTrangChu`; kiến thức: 3 bài mới nhất (trừ bài dự án, sự kiện, tin nội bộ); Zalo: global LienHe.
 * Phần nào không có dữ liệu thì không hiện. Không có nút báo giá hay nút số điện thoại (người dùng 25/11).
 */
export const instant = false;

export const metadata: Metadata = {
  title: { absolute: "SKV Lighting · Màn hình LED, đèn sân khấu, thiết bị hiệu ứng" },
  description: "SKV Lighting cung cấp và thi công màn hình LED, đèn sân khấu, bộ xử lý hình ảnh, thiết bị hiệu ứng cho hội trường, sân khấu và sự kiện trên toàn quốc.",
  alternates: { canonical: siteUrl },
  other: { "skv:id": "tuyen-co-dinh:trang-chu" }, // định danh cho trình quét URL (kế nhiệm trang:99, quyet-dinh.json)
};

/** Ô không gian của bản thử: nhãn, ảnh cắt tay, trang giải pháp ứng viên (ô dẫn tới trang đầu tiên đang sống). */
const KHONG_GIAN: { loai: string; ten: string; anh: string; dich: string[] }[] = [
  { loai: "hoi-truong", ten: "Hội trường", anh: "/trang-chu/khong-gian/hoi-truong.webp", dich: ["/man-hinh-led-hoi-truong/", "/giai-phap-man-hinh-led-hoi-truong/"] },
  { loai: "phong-hop", ten: "Phòng họp", anh: "/trang-chu/khong-gian/phong-hop.webp", dich: ["/man-hinh-led-phong-hop/"] },
  { loai: "san-khau-su-kien", ten: "Sân khấu, sự kiện", anh: "/trang-chu/khong-gian/san-khau-su-kien.webp", dich: ["/man-hinh-led-su-kien/", "/man-hinh-led-san-khau/"] },
  { loai: "tiec-cuoi-nha-hang", ten: "Nhà hàng, tiệc cưới", anh: "/trang-chu/khong-gian/tiec-cuoi-nha-hang.webp", dich: [] },
  { loai: "truong-hoc-co-quan", ten: "Trường học, cơ quan", anh: "/trang-chu/khong-gian/truong-hoc-co-quan.webp", dich: ["/giai-phap-man-hinh-led-truong-hoc/"] },
  { loai: "quang-cao-ngoai-troi", ten: "Quảng cáo ngoài trời", anh: "/trang-chu/khong-gian/quang-cao-ngoai-troi.webp", dich: ["/man-hinh-led-quang-cao/"] },
  { loai: "the-thao-cong-cong", ten: "Thể thao, công cộng", anh: "/trang-chu/khong-gian/the-thao-cong-cong.webp", dich: ["/giai-phap-man-hinh-led-san-van-dong/", "/man-hinh-led-san-van-dong/"] },
];

/** Ảnh ô nhóm thiết bị của bản thử (ảnh công trình / sân khấu SKV có sẵn trong public). */
const ANH_NHOM: Record<string, string> = {
  "man-hinh-led": "/trang-chu/hoi-truong-poster.webp",
  "bo-xu-ly-hinh-anh-va-dieu-khien": "/trang-chu/bo-xu-ly-h2.webp", // NovaStar H2 tại văn phòng SKV (ảnh bản mẫu, chép vào public 26/11)
  "phu-kien-man-led": "/images/projects/skv-cung-cap-40m2-cabin-led-gob-p3-076-cho-doi-tac-saigonled/3.webp",
  "den-san-khau": "/images/home/stage-light.webp",
  "thiet-bi-hieu-ung-san-khau": "/images/home/effects.webp",
  "thiet-bi-phu-tro": "/trang-chu/vat-tu-dung-dich.webp",
};

/** Logo nền sáng có sẵn trong public (khi hãng chưa tải logo nền sáng lên CMS). */
const LOGO_SANG = new Set(["boe", "djpower", "filmbase", "g-energy", "gloshine", "ledman", "magnimage", "muxwave", "novastar", "pixelhue", "yellow-river"]);

/** Loại bài không đưa vào "Kiến thức" (bài dự án đã ở phần Công trình; tin sự kiện, nội bộ không phải kiến thức). */
const LOAI_BAI_LOAI = ["du-an", "su-kien", "noi-bo", "doi-ngoai"];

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

export default async function TrangChu() {
  await connection();
  const payload = await layPayload();
  const [tc, lh, hangR, ctR, cay, cmR] = await Promise.all([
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
    payload.find({ collection: "chuyen-muc", where: { slug: { equals: "hoat-dong-doanh-nghiep" } }, limit: 1, depth: 0, overrideAccess: false, select: { slug: true } }),
  ]);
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
  const ungVien = ["/giai-phap/", "/thuong-hieu/", ...KHONG_GIAN.flatMap((k) => k.dich)].map(khoa).filter((k): k is string => k !== null);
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
  const khongGian = KHONG_GIAN.map((k) => ({ ...k, href: k.dich.map(lk).find(Boolean) ?? lkGiaiPhap, so: demKg.get(k.loai) ?? 0 })).filter(
    (k): k is typeof k & { href: string } => Boolean(k.href),
  );

  // 3 · Công trình: mục của global có đường dẫn khớp một công trình đang xuất bản; không mục nào khớp → 6 mục mặc định.
  const ganCt = (ds: { anh: string; url?: string | null }[]) =>
    ds
      .map((m) => {
        const k = m.url ? khoa(m.url) : null;
        const ct = k ? ctTheoKhoa.get(k) : undefined;
        return ct && m.anh ? { ct, anh: m.anh, href: duongDanChuan(k!) } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 6);
  const tuCms = ganCt(tc.congTrinh ?? []);
  const congTrinh = tuCms.length ? tuCms : ganCt(CONG_TRINH_MAC_DINH);

  // 4 · Thiết bị: nhóm lớn theo loại thiết bị, số sản phẩm đã xuất bản (cùng cách đếm với /san-pham/).
  const nhom = (
    await Promise.all(
      cay
        .con(null)
        .filter((n) => n.loaiNhom === "loai-thiet-bi")
        .map(async (n) => ({ ...n, so: await demSanPham(payload, cay, n.id) })),
    )
  ).filter((n) => n.so > 0);
  const tongSp = nhom.reduce((a, n) => a + n.so, 0);

  // 5 · Hãng: nhà phân phối chính thức lên trước, logo nền sáng (CMS, không thì logo có sẵn trong public).
  const hang = (hangR.docs as unknown as HangTC[])
    .map((h) => ({
      ten: h.ten,
      chinh: h.vaiTro === "nha-phan-phoi-chinh-thuc",
      logo: (h.logoNenSang && typeof h.logoNenSang === "object" ? h.logoNenSang.url : null) || (LOGO_SANG.has(h.slug) ? `/images/brands/logos/${h.slug}-light.png` : null),
    }))
    .filter((h): h is { ten: string; chinh: boolean; logo: string } => Boolean(h.logo))
    .sort((a, b) => Number(b.chinh) - Number(a.chinh));
  const lkThuongHieu = lk("/thuong-hieu/");

  // 6 · Kiến thức: 3 bài mới nhất, trừ bài dự án của công trình và chuyên mục Hoạt động doanh nghiệp.
  const idHddn = (cmR.docs[0] as { id?: number } | undefined)?.id;
  const baiR = await payload.find({
    collection: "bai-viet",
    where: { loaiBai: { not_in: LOAI_BAI_LOAI } },
    sort: ["-ngayDang", "-id"],
    limit: 24,
    depth: 1,
    overrideAccess: false,
    select: { tieuDe: true, slug: true, ngayDang: true, anhDaiDien: true, chuyenMuc: true },
  });
  const idBaiCt = new Set(idsBaiCt.map(String));
  const kienThuc = (baiR.docs as unknown as TheBai[])
    .filter((b) => !idBaiCt.has(String(b.id)))
    .filter((b) => idHddn === undefined || !((b.chuyenMuc as unknown[] | null) ?? []).some((c) => String(idCua(c as never)) === String(idHddn)))
    .slice(0, 3);

  const poster = tc.anhDau || "/trang-chu/hoi-truong-poster.webp";

  return (
    <main className={s.trang}>
      <JsonLd nodes={[nutToChuc(lh), nutWebsite()]} />

      {/* 1 · Đầu trang: video công trình SKV */}
      <section className={s.hero} aria-labelledby="tc-h1">
        <VideoDauTrang
          src={tc.video || "/trang-chu/dau-trang.mp4"}
          srcDienThoai={tc.videoDienThoai || "/trang-chu/dau-trang-m.mp4"}
          poster={poster}
          nhan="Màn hình LED hội trường do SKV lắp đặt"
          lopVideo={s.nen}
          lopNut={s.nutDung}
        />
        <div className={`${s.khung} ${s.heroKhung}`}>
          <div>
            <h1 id="tc-h1" className={s.heroH1}>
              Màn hình LED, lắp đặt trọn gói
            </h1>
            <p className={s.heroDan}>Phân phối chính hãng NovaStar, độc quyền BOE. Thi công cho hội trường, phòng họp, sân khấu.</p>
            <div className={s.hanh}>
              {congTrinh.length ? (
                <a className={`${s.nut} ${s.nutSang}`} href="#cong-trinh">
                  Xem công trình
                </a>
              ) : null}
              <Link className={`${s.lk} ${s.lkTrang}`} href="/san-pham/" prefetch={false}>
                Sản phẩm
              </Link>
            </div>
          </div>
          <p className={s.chuThich}>Video quay tại công trình SKV</p>
        </div>
      </section>

      {/* 2 · Không gian */}
      {khongGian.length ? (
        <section className={`${s.phan} ${s.phanDau}`} aria-labelledby="tc-kg">
          <div className={s.khung}>
            <div className={s.dauPhan}>
              <div>
                <h2 id="tc-kg">Bạn làm cho không gian nào?</h2>
                <p>Mỗi không gian một cách chọn màn, đèn và bộ xử lý. Bắt đầu từ công trình giống của bạn.</p>
              </div>
              {lkGiaiPhap ? (
                <a className={`${s.lk} ${s.lkDo}`} href={lkGiaiPhap}>
                  Tất cả giải pháp
                </a>
              ) : null}
            </div>
            <ul className={s.kg}>
              {khongGian.map((k) => (
                <li key={k.loai}>
                  <a href={k.href}>
                    <span className={s.oAnh}>
                      <img src={k.anh} alt="" width={336} height={420} loading="lazy" decoding="async" />
                      <span className={s.nhan}>
                        <b>{k.ten}</b>
                        {k.so > 0 ? <span>{dinhDangSo(k.so)} công trình</span> : null}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* 3 · Công trình đã bàn giao */}
      {congTrinh.length ? (
        <section className={`${s.phan}${khongGian.length ? "" : ` ${s.phanDau}`}`} id="cong-trinh" aria-labelledby="tc-ct">
          <div className={s.khung}>
            <div className={s.dauPhan}>
              <div>
                <h2 id="tc-ct">Công trình SKV đã bàn giao</h2>
                <p>Ảnh chụp tại công trình. Mỗi công trình ghi rõ thiết bị đã dùng.</p>
              </div>
              <Link className={`${s.lk} ${s.lkDo}`} href="/cong-trinh/" prefetch={false}>
                Xem tất cả công trình
              </Link>
            </div>
            <ul className={s.ctBa}>
              {congTrinh.map(({ ct, anh, href }) => {
                const phu = [nhanKhongGian(ct.loaiKhongGian), namCua(ct)].filter(Boolean).join(" · ");
                return (
                  <li key={ct.id}>
                    <a className={s.theCt} href={href}>
                      <span className={s.oAnh}>
                        <img src={anh} alt="" width={560} height={420} loading="lazy" decoding="async" />
                      </span>
                      <span>
                        <b>{ct.ten}</b>
                        {phu ? <span>{phu}</span> : null}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}

      {/* 4 · Thiết bị */}
      {nhom.length ? (
        <section className={s.phan} aria-labelledby="tc-tb">
          <div className={s.khung}>
            <div className={s.dauPhan}>
              <div>
                <h2 id="tc-tb">Thiết bị SKV cung cấp</h2>
                <p>{dinhDangSo(tongSp)} sản phẩm, thông số lấy từ tài liệu hãng.</p>
              </div>
              <Link className={`${s.lk} ${s.lkDo}`} href="/san-pham/" prefetch={false}>
                Tất cả sản phẩm
              </Link>
            </div>
            <ul className={s.tb}>
              {nhom.map((n) => (
                <li key={n.id}>
                  <a href={`/san-pham/#nhom-${n.slug}`}>
                    <span className={s.oAnh}>{ANH_NHOM[n.slug] ? <img src={ANH_NHOM[n.slug]} alt="" loading="lazy" decoding="async" /> : null}</span>
                    <b>{n.ten}</b>
                    <span>{dinhDangSo(n.so)} sản phẩm</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* 5 · Phân phối chính hãng */}
      {hang.length ? (
        <section className={s.phan} aria-labelledby="tc-pp">
          <div className={s.khung}>
            <div className={s.pp}>
              <div>
                <h2 id="tc-pp">Phân phối chính hãng, hỗ trợ kỹ thuật tận nơi</h2>
                <p>SKV là nhà phân phối chính hãng NovaStar và độc quyền BOE. Thiết bị có nguồn gốc rõ, cấu hình do kỹ thuật SKV tính và lắp đặt.</p>
                {lkThuongHieu ? (
                  <p className={s.ppLk}>
                    <a className={`${s.lk} ${s.lkDo}`} href={lkThuongHieu}>
                      Thương hiệu SKV phân phối
                    </a>
                  </p>
                ) : null}
              </div>
              <ul aria-label="Thương hiệu SKV phân phối">
                {hang.map((h) => (
                  <li key={h.ten} className={h.chinh ? s.chinh : undefined}>
                    <img src={h.logo} alt={h.ten} loading="lazy" decoding="async" />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}

      {/* 6 · Kiến thức */}
      {kienThuc.length ? (
        <section className={s.phan} aria-labelledby="tc-tin">
          <div className={s.khung}>
            <div className={s.dauPhan}>
              <div>
                <h2 id="tc-tin">Kiến thức trước khi làm màn</h2>
              </div>
              <Link className={`${s.lk} ${s.lkDo}`} href="/tai-nguyen/" prefetch={false}>
                Tài nguyên
              </Link>
            </div>
            <ul className={s.tin}>
              {kienThuc.map((b) => {
                const anh = b.anhDaiDien && typeof b.anhDaiDien === "object" ? (b.anhDaiDien as { url?: string | null }).url : null;
                return (
                  <li key={b.id}>
                    <a href={duongDanChuan(b.slug)}>
                      <span className={s.oAnh}>{anh ? <AnhWp src={anh} alt="" sizes="(min-width: 1024px) 420px, 136px" /> : null}</span>
                      <b>{b.tieuDe}</b>
                      {b.ngayDang ? <time dateTime={b.ngayDang}>{ngayVN(b.ngayDang)}</time> : null}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}

      {/* 7 · Kết */}
      <section className={s.ket} aria-labelledby="tc-ket">
        <div className={`${s.khung} ${s.ketKhung}`}>
          <span className={s.oAnh}>
            <img
              src="/images/projects/skv-thi-cong-man-hinh-led-p1-538-indoor-tai-trang-tien-plaza-ha-noi/2.webp"
              alt="Kỹ thuật SKV lắp màn hình LED tại Tràng Tiền Plaza"
              width={800}
              height={600}
              loading="lazy"
              decoding="async"
            />
          </span>
          <div>
            <h2 id="tc-ket">Gửi kích thước hoặc mặt bằng, SKV đề xuất cấu hình</h2>
            <p>Kỹ thuật SKV tính màn, bộ xử lý, đèn phù hợp ngân sách và gửi lại trong ngày làm việc.</p>
            <div className={s.hanh}>
              <a className={`${s.nut} ${s.nutSang}`} href={lh.zaloUrl}>
                Nhắn Zalo cho SKV
              </a>
              <Link className={`${s.lk} ${s.lkTrang}`} href="/lien-he/" prefetch={false}>
                Trang liên hệ
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
