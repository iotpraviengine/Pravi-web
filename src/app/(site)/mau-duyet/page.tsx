import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { AnhWp } from "@/components/AnhWp";
import { layBaiCongKhai, layPayload, NHAN_LOAI_BAI, ngayVN, type AnhCongKhai, type TheBai } from "@/components/mau-trang/chung";
import { anhBiaCongTrinh, nhanKhongGian, type AnhAlbumCt } from "@/components/mau-trang/TrangCongTrinh";
import { docGioiThieu } from "@/lib/gioiThieu";
import { logoHang } from "@/lib/logoHang";

import { HieuUngMau } from "./HieuUngMau";
import m from "./mau-duyet.module.css";

/**
 * Trang mẫu duyệt sau họp 03/12 (giai đoạn 3): banner SKV 2 phương án, thẻ Dự án / Tin tức / Giải pháp với 3 tỷ lệ ảnh × 3
 * cách đặt chữ, hai mức hiệu ứng hiện khi cuộn. Ảnh và chữ thật lấy từ dữ liệu web; KHÔNG phải trang cho khách — chỉ chạy ở
 * bản dev (bản build trả 404), noindex. Xóa khi đã chốt mẫu.
 */
export const metadata: Metadata = { title: "Mẫu duyệt 03/12", robots: { index: false, follow: false } };

const TY_LE = [
  { ma: "1", ten: "3:2", gt: 3 / 2 },
  { ma: "2", ten: "4:3", gt: 4 / 3 },
  { ma: "3", ten: "16:9", gt: 16 / 9 },
] as const;
const CACH_CHU = [
  { ma: "A", ten: "Chữ dưới ảnh, không khung", lop: m.chuDuoi },
  { ma: "B", ten: "Chữ dưới ảnh, trong khung nền xám", lop: m.chuKhung },
  { ma: "C", ten: "Chữ đè lên ảnh (có lớp tối)", lop: m.chuDe },
] as const;

/** Hãng có logo, nhóm theo vai trò đã nhập ở trang hãng (không tự thêm danh xưng). */
const HANG_LOGO = ["boe", "novastar", "pixelhue", "ledman", "muxwave", "djpower", "gloshine", "magnimage", "yellow-river", "filmbase"];

type The = { ten: string; phu: string; anh: string | null; nhan?: string };

async function layDuLieu() {
  const payload = await layPayload();
  const ct = await payload.find({
    collection: "cong-trinh",
    limit: 12,
    sort: ["-ngay", "-id"],
    depth: 1,
    overrideAccess: false,
    select: { ten: true, diaDiem: true, loaiKhongGian: true, anh: true, album: true, xacMinh: true },
  });
  const duAn: The[] = (ct.docs as unknown as { ten: string; diaDiem?: string | null; loaiKhongGian?: string | null; anh?: unknown; album?: AnhAlbumCt[] | null }[])
    .map((c) => ({ ten: c.ten, phu: [nhanKhongGian(c.loaiKhongGian), c.diaDiem].filter(Boolean).join(" · "), anh: anhBiaCongTrinh(c)?.url ?? null }))
    .filter((c) => c.anh)
    .slice(0, 3);

  const moi = await layBaiCongKhai({ loaiBai: { equals: "tin-tuc" } }, 2);
  const poster = await layBaiCongKhai({ slug: { equals: "kham-pha-tinh-nang-uu-viet-cua-den-par-led-54x3w-fullcolor" } }, 1);
  const tin: The[] = [...moi.docs, ...poster.docs].map((b: TheBai) => ({
    ten: b.tieuDe,
    phu: b.ngayDang ? ngayVN(b.ngayDang) : "",
    anh: b.anhDaiDien && typeof b.anhDaiDien === "object" ? ((b.anhDaiDien as AnhCongKhai).url ?? null) : null,
    nhan: NHAN_LOAI_BAI[b.loaiBai ?? ""] ?? undefined,
  }));

  // Ảnh ô không gian đang dùng ở /giai-phap/ (TrangGiaiPhapTong.tsx KHONG_GIAN).
  const giaiPhap: The[] = [
    { ten: "Hội trường", phu: "Hội trường, phòng lễ nhiều hàng ghế", anh: "/images/solutions/hoi-truong.webp" },
    { ten: "Phòng họp", phu: "Phòng họp, họp trực tuyến", anh: "/images/solutions/phong-hop.webp" },
    {
      ten: "Sân khấu",
      phu: "Sân khấu biểu diễn lắp cố định",
      anh: "/images/projects/skv-lighting-cung-cap-lap-dat-man-hinh-led-va-den-san-khau-tai-trung-tam-van-hoa-tinh-dien-bien/0.webp",
    },
  ];

  const hang = await payload.find({
    collection: "thuong-hieu",
    where: { slug: { in: HANG_LOGO } },
    limit: 20,
    depth: 1,
    overrideAccess: false,
    select: { ten: true, slug: true, vaiTro: true, logoNenToi: true },
  });
  const dsHang = HANG_LOGO.map((s) => (hang.docs as unknown as { ten: string; slug: string; vaiTro?: string | null; logoNenToi?: unknown }[]).find((h) => h.slug === s))
    .filter((h): h is NonNullable<typeof h> => Boolean(h))
    .map((h) => ({ ten: h.ten, slug: h.slug, vaiTro: h.vaiTro ?? "doi-tac", logo: logoHang(h.slug, h.logoNenToi) }));

  return { duAn, tin, giaiPhap, dsHang, gt: (await docGioiThieu()).gt };
}

async function AnhThe({ src, khung }: { src: string | null; khung: number }) {
  if (!src) return <span className={m.anhTrong}>Chưa có ảnh</span>;
  return <AnhWp src={src} alt="" khung={khung} sizes="(min-width: 1024px) 400px, 100vw" />;
}

/** Logo bản cho nền tối: đa số là chữ trắng → in một màu mực trên nền sáng. Ledman là hình bầu dục xanh đặc → giữ màu gốc
 * (in một màu thành mảng đen). Pixelhue là logo vuông → cho cao hơn để chữ đọc được. */
const LOGO_MAU_GOC = new Set(["ledman"]);
const LOGO_VUONG = new Set(["pixelhue"]);
function Logo({ h }: { h: { ten: string; slug?: string; logo: string | null } }) {
  const lop = [m.logo, LOGO_MAU_GOC.has(h.slug ?? "") ? m.logoMauGoc : "", LOGO_VUONG.has(h.slug ?? "") ? m.logoVuong : ""].join(" ");
  // eslint-disable-next-line @next/next/no-img-element -- logo tĩnh trong public/
  return h.logo ? <img src={h.logo} alt={h.ten} className={lop} loading="lazy" /> : <span className={m.logoChu}>{h.ten}</span>;
}

export default async function MauDuyet() {
  if (process.env.NODE_ENV === "production") notFound();
  await connection();
  const { duAn, tin, giaiPhap, dsHang, gt } = await layDuLieu();
  const nppChinhThuc = dsHang.filter((h) => h.vaiTro === "nha-phan-phoi-chinh-thuc");
  const doiTac = dsHang.filter((h) => h.vaiTro !== "nha-phan-phoi-chinh-thuc");
  const loai = [
    { ma: "DA", ten: "Dự án", ds: duAn },
    { ma: "TT", ten: "Tin tức", ds: tin },
    { ma: "GP", ten: "Giải pháp", ds: giaiPhap },
  ];

  return (
    <main className={`container ${m.trang}`}>
      <header className={m.dau}>
        <h1>Mẫu duyệt sau họp 03/12</h1>
        <p>
          Ảnh và chữ lấy từ dữ liệu web thật. Mỗi mẫu có một mã (vd <b>PA1</b>, <b>DA·2B</b>, <b>HU-8</b>) để chọn. Trang này chỉ có ở
          bản chạy thử trên máy, khách không thấy.
        </p>
        <nav aria-label="Các phần mẫu" className={m.mucLuc}>
          <a href="#banner">Banner SKV</a>
          <a href="#the">Thẻ Dự án · Tin tức · Giải pháp</a>
          <a href="#hieu-ung">Hiệu ứng khi cuộn</a>
        </nav>
      </header>

      {/* ---------- 1. Banner ---------- */}
      <section id="banner" className={m.phan} aria-labelledby="t-banner">
        <h2 id="t-banner">Banner SKV</h2>
        <p className={m.ghiChu}>
          Đã chốt: trang chủ bản đầy đủ, hub một dải mỏng, trang chi tiết không có. Danh xưng hãng lấy đúng vai trò đã nhập ở trang hãng
          (Nhà phân phối chính thức: {nppChinhThuc.map((h) => h.ten).join(", ")}; các hãng khác: Đối tác). Câu giới thiệu và ba việc lấy
          từ mục “Chúng tôi là ai”.
        </p>

        <h3 className={m.maMau}>PA1 · Chữ dẫn, logo đi kèm</h3>
        <p className={m.nhanMau}>Trang chủ (đầy đủ)</p>
        <div className={m.pa1}>
          <div className={m.pa1Chu}>
            <p className={m.pa1Ten}>SKV Lighting</p>
            <p className={m.pa1Cau}>{(gt.doan ?? "").split(". ")[0]}.</p>
            <ul className={m.pa1Viec}>
              {(gt.viecLam ?? []).map((v) => (
                <li key={v.ten}>
                  <b>{v.ten}</b>
                  <span>{v.moTa}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className={m.pa1Hang}>
            <p className={m.nhomHang}>Nhà phân phối chính thức</p>
            <ul className={m.dsLogoLon}>
              {nppChinhThuc.map((h) => (
                <li key={h.slug}>
                  <Logo h={h} />
                </li>
              ))}
            </ul>
            <p className={m.nhomHang}>Đối tác</p>
            <ul className={m.dsLogo}>
              {doiTac.map((h) => (
                <li key={h.slug}>
                  <Logo h={h} />
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className={m.nhanMau}>Hub (dải mỏng, vd đầu /cong-trinh/, /giai-phap/, /san-pham/)</p>
        <div className={m.pa1Mong}>
          <p>
            <b>SKV Lighting</b> cung cấp và thi công màn hình LED, đèn sân khấu, thiết bị hiệu ứng.
          </p>
          <p className={m.pa1MongHang}>
            Nhà phân phối chính thức
            {nppChinhThuc.map((h) => (
              <Logo key={h.slug} h={h} />
            ))}
          </p>
          <Link href="/ve-skv-lighting/">Về SKV →</Link>
        </div>

        <h3 className={m.maMau}>PA2 · Ảnh công trình thật dẫn, chữ và logo bên cạnh</h3>
        <p className={m.nhanMau}>Trang chủ (đầy đủ)</p>
        <div className={m.pa2}>
          {/* Ảnh công trình đã duyệt cho đầu trang chủ (HeroCongTrinh): phòng họp Bắc Ninh, không chữ chèn. */}
          <div className={m.pa2Anh}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh đã tối ưu trong public/ */}
            <img src="/trang-chu/hero/phong-hop-bac-ninh-1440.webp" alt="Màn hình LED phòng họp SKV thi công tại Bắc Ninh" loading="lazy" />
          </div>
          <div className={m.pa2Chu}>
            <p className={m.pa1Ten}>SKV Lighting</p>
            <p className={m.pa1Cau}>{(gt.doan ?? "").split(". ")[0]}.</p>
            {gt.daThiCongCho ? <p className={m.pa2Khach}>Đã thi công cho {gt.daThiCongCho}</p> : null}
            <ul className={m.dsLogoHang}>
              {dsHang.map((h) => (
                <li key={h.slug} title={h.vaiTro === "nha-phan-phoi-chinh-thuc" ? "Nhà phân phối chính thức" : "Đối tác"}>
                  <Logo h={h} />
                </li>
              ))}
            </ul>
            <p className={m.pa2Chu2}>Nhà phân phối chính thức {nppChinhThuc.map((h) => h.ten).join(", ")} · đối tác của các hãng còn lại.</p>
          </div>
        </div>
        <p className={m.nhanMau}>Hub (dải mỏng: dải logo, chữ nhỏ)</p>
        <div className={m.pa2Mong}>
          <ul className={m.dsLogo}>
            {dsHang.map((h) => (
              <li key={h.slug}>
                <Logo h={h} />
              </li>
            ))}
          </ul>
          <p>
            SKV cung cấp, thi công thiết bị của các hãng trên · <Link href="/ve-skv-lighting/">Về SKV →</Link>
          </p>
        </div>
      </section>

      {/* ---------- 2. Thẻ ---------- */}
      <section id="the" className={m.phan} aria-labelledby="t-the">
        <h2 id="t-the">Thẻ Dự án · Tin tức · Giải pháp</h2>
        <p className={m.ghiChu}>
          Mã = loại · tỷ lệ · cách đặt chữ (vd <b>DA·1A</b> = Dự án, ảnh 3:2, chữ dưới ảnh). Ảnh lệch tỷ lệ quá nhiều (ảnh thứ ba của Tin
          tức là poster dọc) hiện trọn trên nền xám thay vì bị cắt — đây là cách đã sửa nhanh. Ảnh thiết bị trong dự án không nằm trong
          phần này (luôn hiện trọn).
        </p>
        {loai.map((l) => (
          <div key={l.ma} className={m.khoiLoai}>
            <h3 className={m.maMau}>{l.ten}</h3>
            {CACH_CHU.map((c) => (
              <div key={c.ma}>
                <p className={m.nhanMau}>
                  {c.ma} · {c.ten}
                </p>
                <div className={m.luoiMau}>
                  {TY_LE.map((t, i) => {
                    const x = l.ds[i % l.ds.length];
                    if (!x) return null;
                    return (
                      <figure key={t.ma} className={m.oMau}>
                        <figcaption className={m.maO}>
                          {l.ma}·{t.ma}
                          {c.ma} — {t.ten}
                        </figcaption>
                        <a href="#the" className={`${m.the} ${c.lop}`} style={{ ["--ty-le" as string]: String(t.gt) }}>
                          <span className={m.theAnh}>
                            <AnhThe src={x.anh} khung={t.gt} />
                          </span>
                          <span className={m.theChu}>
                            {x.nhan && l.ma === "TT" ? <span className={m.theNhan}>{x.nhan}</span> : null}
                            <b className={m.theTen}>{x.ten}</b>
                            {x.phu ? <span className={m.thePhu}>{x.phu}</span> : null}
                          </span>
                        </a>
                      </figure>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ))}
      </section>

      {/* ---------- 3. Hiệu ứng ---------- */}
      <section id="hieu-ung" className={m.phan} aria-labelledby="t-hu">
        <h2 id="t-hu">Hiệu ứng khi cuộn</h2>
        <p className={m.ghiChu}>
          Cuộn tới đâu hiện nhẹ tới đó: chỉ đổi độ mờ và dịch lên, 350 ms, mỗi thẻ chạy một lần, thẻ sau trễ 60 ms. Không chạy khi máy
          bật “giảm chuyển động”; nội dung vẫn hiện đủ nếu JavaScript không chạy. Rê chuột / bấm: tên đổi màu, ảnh phóng rất nhẹ, nút co
          lại khi bấm. So sánh hai mức dịch trên cùng trang; bấm “Chạy lại” để xem lại.
        </p>
        <HieuUngMau />
        <div className={m.haiCot}>
          {[
            { ma: "HU-8", ten: "Dịch 8 px", lop: m.hien8 },
            { ma: "HU-12", ten: "Dịch 12 px", lop: m.hien12 },
          ].map((h) => (
            <div key={h.ma}>
              <h3 className={m.maMau}>
                {h.ma} · {h.ten}
              </h3>
              <ul className={`${m.luoiHieuUng} ${h.lop}`} data-hien-khi-cuon="">
                {[...duAn, ...tin, ...giaiPhap].map((x, i) => (
                  <li key={i}>
                    <a href="#hieu-ung" className={`${m.the} ${m.chuDuoi}`} style={{ ["--ty-le" as string]: String(3 / 2) }}>
                      <span className={m.theAnh}>
                        <AnhThe src={x.anh} khung={3 / 2} />
                      </span>
                      <span className={m.theChu}>
                        <b className={m.theTen}>{x.ten}</b>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
