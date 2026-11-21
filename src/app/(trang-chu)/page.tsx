import config from "@payload-config";
import Link from "next/link";
import { connection } from "next/server";
import { getPayload } from "payload";

import { JsonLd } from "@/components/JsonLd";
import { KhoiDongCanh } from "@/components/trang-chu/KhoiDongCanh";
import { linkZalo, soTel, type LienHeDuLieu } from "@/globals/LienHe";
import type { TrangChuDuLieu } from "@/globals/TrangChu";
import { KHI_NAO_CAN, LOAI_CONG_TRINH } from "@/lib/kiemSoDienThoai";
import { duongDanChuan, khoaTra } from "@/lib/chuanHoaUrl";
import { docDieuHuong, tatCaMuc } from "@/lib/dieuHuong";
import { laTuyenCoDinhDaDung } from "@/lib/tuyenDanhRieng";
import { nutToChuc, nutWebsite } from "@/lib/duLieuCauTruc";

/**
 * Trang chủ "từng cảnh" (T054–T056) — chuyển từ bản duyệt v17 (docs/dau-vao.md). Server Component dựng toàn bộ chữ từ
 * global TrangChu / LienHe và đối tác từ ThuongHieu `hienTrangChu`; KhoiDongCanh (client) chạy canvas/video.
 * Không JavaScript: đủ chữ, ảnh tĩnh, gọi/Zalo, và form gửi thẳng tới /api/bao-gia (303 → /lien-he/da-nhan/).
 * Chờ dữ liệu trên máy chủ rồi mới gửi HTML (không Suspense) — nội dung có sẵn khi tắt JavaScript.
 */
export const instant = false;

/** Logo đối tác của bản duyệt (khi hãng chưa có logo tải lên trong CMS). */
const LOGO_BAN_DUYET: Record<string, string> = Object.fromEntries(
  ["boe", "novastar", "pixelhue", "ledman", "muxwave", "gloshine", "yellow-river", "djpower", "magnimage", "filmbase"].map((s) => [s, `/trang-chu/logo/${s}.png`]),
);

type HangTC = { id: number; ten: string; slug: string; logoNenToi?: { url?: string | null } | number | null };

const ngayVi = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
};

/** Nút dừng hiệu ứng chuyển động (dùng chung trạng thái với nút dừng video đầu trang) — WCAG 2.2.2, Codex P4-12. */
function NutDung({ className, chu = false }: { className: string; chu?: boolean }) {
  return (
    <button type="button" className={className} aria-label="Dừng hiệu ứng chuyển động">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path className="i-dung" d="M8 5h3v14H8zM13 5h3v14h-3z" />
        <path className="i-chay" d="M8 5l11 7-11 7z" />
      </svg>
      {chu ? <span aria-hidden="true">Dừng hiệu ứng</span> : null}
    </button>
  );
}

export default async function TrangChu() {
  await connection();
  const payload = await getPayload({ config });
  const [tc, lh, hangR, dh] = await Promise.all([
    payload.findGlobal({ slug: "trang-chu", depth: 0 }) as Promise<unknown> as Promise<TrangChuDuLieu>,
    payload.findGlobal({ slug: "lien-he", depth: 0 }) as Promise<unknown> as Promise<LienHeDuLieu>,
    payload.find({ collection: "thuong-hieu", where: { hienTrangChu: { equals: true } }, sort: ["thuTu", "ten"], limit: 24, depth: 1, overrideAccess: false }),
    docDieuHuong(),
  ]);
  const tel = soTel(lh.hotline);
  const zalo = linkZalo(lh.zalo);
  const doiTac = (hangR.docs as unknown as HangTC[])
    .map((h) => ({ ten: h.ten, logo: (h.logoNenToi && typeof h.logoNenToi === "object" ? h.logoNenToi.url : null) || LOGO_BAN_DUYET[h.slug] }))
    .filter((h): h is { ten: string; logo: string } => Boolean(h.logo));
  const congTrinh = tc.congTrinh ?? [];
  const nuaDau = congTrinh.slice(0, Math.ceil(congTrinh.length / 2));
  const nuaSau = congTrinh.slice(Math.ceil(congTrinh.length / 2));
  const camKet = (tc.camKet ?? []).filter((c) => c.noiDung && c.noiDung.trim());
  const oSp = tc.oSanPham ?? [];
  const o = (loai: string) => oSp.find((x) => x.loai === loai);
  // Chỉ hiện liên kết khi đích đang sống (tuyến cố định đã dựng hoặc có trong bảng Đường dẫn) — Codex P4-15. Tra theo URL
  // HIỆU LỰC (sau khi áp mặc định) và cùng cách chuẩn hóa với proxy (khoaTra: giải mã, NFC, bỏ / thừa).
  const dichCT = tc.lienKetCongTrinh || "/cong-trinh/";
  const dichTin = tc.lienKetTinTuc || "/tin-tuc/";
  const dichManLed = tc.lienKetManLed || "/man-hinh-led/";
  const dichDen = tc.lienKetDenSanKhau || "/den-san-khau/";
  const khoa = (u: string) => {
    try {
      return khoaTra(new URL(u, "http://x").pathname);
    } catch {
      return null;
    }
  };
  // Thanh trên cùng: dùng CHUNG menu đầu trang trong CMS (Điều hướng) với trang con — người dùng chốt 21/11 phương án B +
  // Về SKV. Chỉ cấp 1 (giữ thiết kế bản duyệt); mục có phần tương ứng trong trang thì tô sáng khi cuộn tới (data-phan).
  const PHAN_THEO_URL: Record<string, string> = { "/san-pham/": "san-pham", "/thuong-hieu/": "doi-tac", "/cong-trinh/": "cong-trinh" };
  const menu = tatCaMuc(dh);
  const MENU_TREN = dh.muc
    .filter((m): m is typeof m & { href: string } => Boolean(m.href))
    .map((m) => ({ nhan: m.nhan, url: m.href, phan: PHAN_THEO_URL[m.href] ?? "" }));
  const ungVien = [...MENU_TREN.map((m) => m.url), dichCT, dichTin, dichManLed, dichDen,...oSp.map((x) => x.url), ...congTrinh.map((c) => c.url), ...(tc.tinNoiBat ?? []).map((t) => t.url)]
    .filter((u): u is string => Boolean(u) && u!.startsWith("/") && !u!.startsWith("//"))
    .map(khoa)
    .filter((k): k is string => k !== null);
  const song = new Set<string>(ungVien.filter(laTuyenCoDinhDaDung));
  if (ungVien.length) {
    const dd = await payload.find({ collection: "duong-dan", where: { slug: { in: [...new Set(ungVien)] } }, limit: 200, depth: 0, overrideAccess: true, select: { slug: true } });
    for (const d of dd.docs as unknown as { slug: string }[]) song.add(d.slug);
  }
  // Trả href CHUẨN dựng từ tuyến đã xác minh (bỏ query/#): `?trang=999999` hay tham số lạ trong CMS không lọt ra CTA (P4-15).
  const lk = (u?: string | null) => {
    if (!u || !u.startsWith("/") || u.startsWith("//")) return null;
    const k = khoa(u);
    return k !== null && song.has(k) ? duongDanChuan(k) : null;
  };
  const lkCT = lk(dichCT);
  const lkTin = lk(dichTin);

  const dongCongTrinh = (ds: typeof congTrinh, nguoc = false) => (
    <ul className={`marq__row${nguoc ? " marq__row--rev" : ""}`}>
      {[...ds, ...ds].map((c, i) => {
        const lap = i >= ds.length;
        return (
          <li key={i} aria-hidden={lap || undefined}>
            {lk(c.url) || lkCT ? (
              <a className="marq__a" href={(lk(c.url) || lkCT)!} tabIndex={lap ? -1 : undefined}>
                <img src={c.anh} width={560} height={420} alt="" loading="lazy" />
                <span>{c.ten}</span>
              </a>
            ) : (
              <div className="marq__a">
                <img src={c.anh} width={560} height={420} alt="" loading="lazy" />
                <span>{c.ten}</span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <JsonLd nodes={[nutToChuc(lh), nutWebsite()]} />
      <a className="skip" href="#nhan-bao-gia">
        Chuyển đến phần nhận báo giá
      </a>

      <header className="nav">
        <a className="nav__brand" href="#man-led" aria-label="SKV Lighting, về đầu trang">
          <img src="/trang-chu/skv-logo.png" width={256} height={212} alt="" />
          <span>SKV Lighting</span>
        </a>
        <nav className="nav__links" aria-label="Menu chính">
          {MENU_TREN.map((m) => (
            <a key={m.url} href={m.url} data-phan={m.phan || undefined}>
              {m.nhan}
            </a>
          ))}
        </nav>
        {/* Người dùng 21/11: bỏ số điện thoại ở thanh trên (hotline vẫn ở khối liên hệ cuối trang). */}
        <div className="nav__end">
          <a className="btn btn--primary nav__cta" href="#nhan-bao-gia">
            Nhận báo giá
          </a>
        </div>
      </header>

      <main id="main">
        {/* 1 · SKV cung cấp gì: video màn LED chạy liên tục */}
        <section className="sc sc--hero" id="man-led">
          <div className="sc__stage">
            <div className="media" aria-hidden="true">
              <img className="hero__poster" src={tc.anhDau || "/trang-chu/hoi-truong-poster.webp"} alt="" fetchPriority="high" />
              <video className="hero__video" muted playsInline loop autoPlay preload="auto" data-src={tc.video || "/trang-chu/dau-trang.mp4"} data-src-m={tc.videoDienThoai || "/trang-chu/dau-trang-m.mp4"} />
            </div>
            <button type="button" className="hero__pause" aria-label="Dừng hiệu ứng chuyển động">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path className="i-dung" d="M8 5h3v14H8zM13 5h3v14h-3z" />
                <path className="i-chay" d="M8 5l11 7-11 7z" />
              </svg>
            </button>
            {tc.chuThichCongTrinh ? (
              <a className="hero__cap" href="#cong-trinh">
                <span>Đã thi công cho</span>
                <b>{tc.chuThichCongTrinh}</b>
                <i>Xem công trình ›</i>
              </a>
            ) : null}
            <div className="cp cp--hero on">
              <div className="scrim scrim--hero" />
              <div className="copy hero__copy">
                {tc.dongNho ? <p className="hero__eyebrow">{tc.dongNho}</p> : null}
                <h1 className="hero__h1">
                  {tc.tieuDe}{" "}
                  {tc.tieuDeNhan ? (
                    <span>
                      {tc.tieuDeNhan.split(" ").slice(0, -2).join(" ")} <em>{tc.tieuDeNhan.split(" ").slice(-2).join(" ")}</em>
                    </span>
                  ) : null}
                </h1>
                {tc.doanDau ? <p className="hero__lead">{tc.doanDau}</p> : null}
                <div className="actions">
                  <a className="btn btn--primary" href="#nhan-bao-gia">
                    Nhận báo giá
                  </a>
                  <a className="btn btn--ghost" href={tel}>
                    Gọi {lh.hotline}
                  </a>
                </div>
              </div>
            </div>
          </div>
          <img className="tinh tinh--wide" src="/trang-chu/hoi-truong-poster.webp" width={1920} height={1080} alt="Hội trường có màn hình LED lớn đang chiếu cảnh dưới biển" loading="lazy" />
        </section>

        {/* 2 · Soi điểm ảnh */}
        <section className="sc sc--pitch" id="diem-anh">
          <div className="sc__stage">
            <div className="media" aria-hidden="true">
              <canvas className="m--dots" />
              <canvas className="m--3d" />
            </div>
            <div className="pitch__split" aria-hidden="true">
              <span className="pitch__lbl">Một góc màn LED rộng 4 m, phóng to như đứng sát</span>
            </div>
            <div className="cp cp--pitch">
              <div className="scrim scrim--col" />
              <div className="copy">
                <h2>Soi từng điểm ảnh.</h2>
                <div className="pitch" role="group" aria-labelledby="pitch-tieu-de">
                  <p className="pitch__title" id="pitch-tieu-de">
                    Kéo để đổi bước điểm ảnh
                  </p>
                  <div className="pitch__read" aria-live="polite">
                    <b className="pitch__p">P2.5</b>
                    <span className="pitch__note">Màn 4 m có 1.600 × 900 điểm ảnh. Chữ nhỏ cao 1,3 cm còn 5,2 điểm ảnh: khó đọc.</span>
                  </div>
                  <input className="pitch__range" type="range" min="1.2" max="5" step="0.1" defaultValue="2.5" aria-label="Bước điểm ảnh, từ P1.2 đến P5" aria-valuetext="P2.5" />
                  <div className="pitch__chips">
                    <button type="button" data-p="1.2">
                      P1.2
                    </button>
                    <button type="button" data-p="2.5" aria-pressed="true">
                      P2.5
                    </button>
                    <button type="button" data-p="5">
                      P5
                    </button>
                  </div>
                  <p className="pitch__title dist__title" id="dist-tieu-de">
                    Lùi ra xa để xem
                  </p>
                  <div className="pitch__read dist__read" aria-live="polite">
                    <b className="pitch__p dist__m">3 m</b>
                    <span className="pitch__note dist__note">P2.5 ở 3 m: vẫn thấy hạt. Lùi tới 5 m là mịn. Xem đẹp từ 5–7,5 m.</span>
                  </div>
                  <input className="pitch__range dist__range" type="range" min="0" max="100" step="1" defaultValue="37" aria-labelledby="dist-tieu-de" aria-valuetext="3 m" />
                  <div className="pitch__chips dist__chips">
                    <button type="button" data-d="1">
                      1 m
                    </button>
                    <button type="button" data-d="3" aria-pressed="true">
                      3 m
                    </button>
                    <button type="button" data-d="8">
                      8 m
                    </button>
                    <button type="button" data-d="20">
                      20 m
                    </button>
                  </div>
                  <p className="pitch__fine">
                    Mô phỏng theo đúng số điểm ảnh của màn 4 × 2,25 m, không phải ảnh chụp. Hạt nhòa theo quy tắc khoảng cách xem: gần nhất 1 m mỗi mm bước điểm ảnh, xem đẹp 2–3 m mỗi mm.
                  </p>
                </div>
                {lk(dichManLed) ? (
                  <a className="more" href={lk(dichManLed)!}>
                    Xem màn hình LED ›
                  </a>
                ) : null}
              </div>
            </div>
          </div>
          <figure className="tinh">
            <img src="/trang-chu/so-sanh-p.webp" width={1500} height={520} alt="Cùng một hình ở ba bước điểm ảnh P1.2, P2.5 và P5" loading="lazy" />
            <figcaption>Từ trái sang: P1.2, P2.5, P5 (mô phỏng tỉ lệ).</figcaption>
          </figure>
        </section>

        {/* 3 · Đèn sân khấu: cuộn tới đâu đèn bật tới đó */}
        <section className="sc sc--stage" id="den-san-khau">
          <div className="sc__stage">
            <div className="media" aria-hidden="true">
              <img className="stage__img" src="/trang-chu/san-khau.webp" width={800} height={600} alt="" />
              <canvas className="stage__fx" />
            </div>
            <NutDung className="nut-dung nut-dung--canh" />
            <div className="cp cp--stage">
              <div className="scrim scrim--hero" />
              <div className="copy">
                <h2>Bật đèn, sân khấu rực sáng.</h2>
                <p>Moving head, beam, par. Lắp đặt trọn gói.</p>
                {lk(dichDen) ? (
                  <a className="more" href={lk(dichDen)!}>
                    Xem đèn sân khấu ›
                  </a>
                ) : null}
              </div>
            </div>
          </div>
          <img className="tinh tinh--wide" src="/trang-chu/san-khau.webp" width={800} height={600} alt="Giàn đèn moving head và màn LED trên sân khấu hội trường" loading="lazy" />
        </section>

        {/* 4 · Sản phẩm còn lại: 2 sản phẩm một khung */}
        <section className="flow flow--tiles" id="san-pham">
          <h2 className="sr-only">Sản phẩm khác</h2>
          <div className="wrap nut-dung__hang">
            <NutDung className="nut-dung nut-dung--chu" chu />
          </div>
          <div className="wrap tiles">
            {o("xu-ly") ? (
              <article className="tile tile--proc rv">
                <div className="tile__head">
                  <h3>{o("xu-ly")!.tieuDe}</h3>
                  {o("xu-ly")!.mieuTa ? <p>{o("xu-ly")!.mieuTa}</p> : null}
                  {lk(o("xu-ly")!.url) ? (
                    <a className="more" href={lk(o("xu-ly")!.url)!}>
                      {o("xu-ly")!.nhan}
                    </a>
                  ) : null}
                </div>
                <div className="net net--mini" role="img" aria-label="PixelHue Q8 nhận tín hiệu từ camera, máy tính, media server và xuất ra màn LED, máy chiếu, màn giám sát">
                  <svg className="net__lines" aria-hidden="true" />
                  <ul className="net__col net__in" aria-hidden="true">
                    <li className="node">
                      <span className="node__ico">
                        <svg viewBox="0 0 48 48">
                          <rect x="5" y="14" width="26" height="20" rx="3" />
                          <path d="M31 21l11-6v18l-11-6z" />
                          <circle cx="18" cy="24" r="5" />
                        </svg>
                      </span>
                      <b>Camera</b>
                    </li>
                    <li className="node">
                      <span className="node__ico">
                        <svg viewBox="0 0 48 48">
                          <rect x="9" y="11" width="30" height="20" rx="2" />
                          <path d="M4 36h40l-3 3H7z" />
                        </svg>
                      </span>
                      <b>Máy tính</b>
                    </li>
                    <li className="node">
                      <span className="node__ico">
                        <svg viewBox="0 0 48 48">
                          <rect x="8" y="8" width="32" height="10" rx="2" />
                          <rect x="8" y="20" width="32" height="10" rx="2" />
                          <rect x="8" y="32" width="32" height="8" rx="2" />
                          <path d="M14 13h6M14 25h6" />
                        </svg>
                      </span>
                      <b>Media server</b>
                    </li>
                  </ul>
                  <div className="net__hub">
                    <img src="/trang-chu/q8.webp" width={486} height={321} alt="" />
                    <span>PixelHue Q8</span>
                  </div>
                  <ul className="net__col net__out" aria-hidden="true">
                    <li className="node node--led">
                      <canvas className="node__led" />
                      <b>Màn LED</b>
                    </li>
                    <li className="node">
                      <span className="node__ico">
                        <svg viewBox="0 0 48 48">
                          <rect x="4" y="16" width="40" height="18" rx="4" />
                          <circle cx="32" cy="25" r="5" />
                          <path d="M10 34v4M38 34v4" />
                        </svg>
                      </span>
                      <b>Máy chiếu</b>
                    </li>
                    <li className="node">
                      <span className="node__ico">
                        <svg viewBox="0 0 48 48">
                          <rect x="5" y="9" width="38" height="24" rx="2" />
                          <path d="M5 21h38M24 9v24M18 40h12M24 33v7" />
                        </svg>
                      </span>
                      <b>Màn giám sát</b>
                    </li>
                  </ul>
                </div>
              </article>
            ) : null}
            {o("hieu-ung") ? (
              <article className="tile tile--fx rv">
                <div className="tile__head">
                  <h3>{o("hieu-ung")!.tieuDe}</h3>
                  {o("hieu-ung")!.mieuTa ? <p>{o("hieu-ung")!.mieuTa}</p> : null}
                  {lk(o("hieu-ung")!.url) ? (
                    <a className="more" href={lk(o("hieu-ung")!.url)!}>
                      {o("hieu-ung")!.nhan}
                    </a>
                  ) : null}
                </div>
                <div className="tile__media">
                  <img className="tile__poster" src="/trang-chu/hieu-ung-poster.webp" alt="" loading="lazy" />
                  <video className="tile__video" muted playsInline preload="none" data-src="/trang-chu/hieu-ung.mp4" data-src-m="/trang-chu/hieu-ung-m.mp4" aria-hidden="true" />
                </div>
              </article>
            ) : null}
            {o("tuyet") ? (
              <article className="tile tile--snow rv">
                <div className="tile__head">
                  <h3>{o("tuyet")!.tieuDe}</h3>
                  {o("tuyet")!.mieuTa ? <p>{o("tuyet")!.mieuTa}</p> : null}
                  {lk(o("tuyet")!.url) ? (
                    <a className="more" href={lk(o("tuyet")!.url)!}>
                      {o("tuyet")!.nhan}
                    </a>
                  ) : null}
                </div>
                <div className="tile__media tile__media--snow">
                  <img className="snow__machine" src="/trang-chu/may-tuyet.webp" width={1100} height={807} alt="Máy phun tuyết SKV-SM2000-D" loading="lazy" />
                  <canvas className="snow__flakes" aria-hidden="true" />
                </div>
              </article>
            ) : null}
            {o("bong-bong") ? (
              <article className="tile tile--bubble rv">
                <div className="tile__head">
                  <h3>{o("bong-bong")!.tieuDe}</h3>
                  {o("bong-bong")!.mieuTa ? <p>{o("bong-bong")!.mieuTa}</p> : null}
                  {lk(o("bong-bong")!.url) ? (
                    <a className="more" href={lk(o("bong-bong")!.url)!}>
                      {o("bong-bong")!.nhan}
                    </a>
                  ) : null}
                </div>
                <div className="tile__media tile__media--bubble">
                  <img className="bubble__machine" src="/trang-chu/may-bong-bong.webp" width={398} height={319} alt="Máy phun bong bóng SKV-BB02" loading="lazy" />
                  <canvas className="bubbles" aria-hidden="true" />
                </div>
              </article>
            ) : null}
          </div>
        </section>

        {/* 5 · Công trình đã làm */}
        <section className="flow flow--work" id="cong-trinh">
          <div className="wrap head-row rv">
            <h2>Công trình SKV đã làm</h2>
            <div className="head-row__end">
              <button type="button" className="marq__toggle">
                Tạm dừng
              </button>
              {lkCT ? (
                <a className="more" href={lkCT}>
                  Xem tất cả dự án ›
                </a>
              ) : null}
            </div>
          </div>
          <div className="marq rv" role="group" aria-label="Ảnh các công trình SKV đã thi công">
            {dongCongTrinh(nuaDau)}
            {dongCongTrinh(nuaSau, true)}
          </div>
        </section>

        <section className="flow flow--news" id="doi-tac">
          <div className="wrap grid2">
            <div className="panel rv">
              <h2>Đối tác chính thức</h2>
              <ul className="logos">
                {doiTac.map((h) => (
                  <li key={h.ten}>
                    <img src={h.logo} alt={h.ten} loading="lazy" />
                  </li>
                ))}
              </ul>
            </div>
            <div className="panel rv">
              <div className="head-row">
                <h2>Tin tức mới</h2>
                {lkTin ? (
                  <a className="more" href={lkTin}>
                    Tất cả tin ›
                  </a>
                ) : null}
              </div>
              <ul className="news">
                {(tc.tinNoiBat ?? []).map((t, i) => (
                  <li key={i}>
                    {(() => {
                      const ben = (
                        <>
                          {t.anh ? <img src={t.anh} width={800} height={481} alt="" loading="lazy" /> : null}
                          <span>
                            <b>{t.tieuDe}</b>
                            <time dateTime={t.ngay.slice(0, 10)}>
                              {ngayVi(t.ngay)}
                              {t.nhan ? ` · ${t.nhan}` : ""}
                            </time>
                          </span>
                        </>
                      );
                      const dich = lk(t.url) || lkTin;
                      return dich ? <a href={dich}>{ben}</a> : <div className="news__muc">{ben}</div>;
                    })()}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="flow flow--steps" id="quy-trinh">
          <div className="wrap panel panel--wide rv">
            <h2>Làm việc với SKV</h2>
            <ol className="steps steps--short">
              {(tc.buoc ?? []).map((b, i) => (
                <li key={i}>
                  <b>{b.ten}</b>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="flow flow--close" id="bao-gia">
          <div className="wrap panel close2">
            <a className="ledwall rv" href={tel} aria-label={`Gọi hotline SKV ${lh.hotline}`} data-hotline={lh.hotline}>
              <div className="ledwall__in">
                <img src="/trang-chu/hoi-truong-poster.webp" width={1920} height={1080} alt="" loading="lazy" />
                <canvas className="ledwall__c" aria-hidden="true" />
              </div>
              <span className="ledwall__goi" aria-hidden="true">
                Bấm để gọi
              </span>
            </a>
            <div className="close2__side rv">
              <div className="close2__say">
                <h2>{tc.tieuDeBaoGia || "Bắt đầu dự án của bạn."}</h2>
                {tc.doanBaoGia ? <p>{tc.doanBaoGia}</p> : null}
                {camKet.length ? (
                  <ul className="promise promise--close" aria-label="SKV cam kết">
                    {camKet.map((c, i) => (
                      <li key={i}>
                        <b>{c.ten}</b>
                        <em>{c.noiDung}</em>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p className="close__links">
                  <a className="btn btn--ghost" href={tel}>
                    Gọi {lh.hotline}
                  </a>
                  <a className="btn btn--ghost" href={zalo}>
                    Nhắn Zalo
                  </a>
                  <a className="close__mail" href={`mailto:${lh.email}`}>
                    {lh.email}
                  </a>
                </p>
              </div>
              {/* Gửi được không JavaScript: POST thẳng tới API (303 → trang đã nhận; sai → trang form 422). */}
              <form className="quote" id="nhan-bao-gia" method="post" action="/api/bao-gia" noValidate>
                <div className="quote__tomtat" role="alert" tabIndex={-1} hidden />
                <label className="f f--full">
                  <span>
                    Số điện thoại hoặc Zalo <i aria-hidden="true">*</i>
                  </span>
                  <input name="soDienThoai" type="tel" inputMode="tel" autoComplete="tel" required placeholder="09xx xxx xxx" aria-describedby="phone-msg" />
                </label>
                <p className="f__msg" id="phone-msg" hidden>
                  Số chưa đúng. Nhập số di động 10 số (ví dụ 0912&nbsp;345&nbsp;678) hoặc số bàn có mã vùng.
                </p>
                <label className="f">
                  <span>Loại công trình</span>
                  <select name="loaiCongTrinh" defaultValue="">
                    <option value="">Chọn…</option>
                    {LOAI_CONG_TRINH.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label className="f">
                  <span>Diện tích màn, m²</span>
                  <input name="dienTich" inputMode="decimal" placeholder="Ví dụ 12" pattern="[0-9]+([.,][0-9]+)?" aria-describedby="m2-msg" />
                </label>
                <p className="f__msg" id="m2-msg" hidden>
                  Chỉ nhập số, ví dụ 12 hoặc 7,5.
                </p>
                <label className="f f--full">
                  <span>Khi nào cần</span>
                  <select name="khiNaoCan" defaultValue="">
                    <option value="">Chọn…</option>
                    {KHI_NAO_CAN.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <input type="hidden" name="trangGui" value="/" />
                <div className="sr-only" aria-hidden="true">
                  <label>
                    Để trống ô này
                    <input name="website" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>
                <button className="btn btn--primary f--full" type="submit">
                  Nhận báo giá
                </button>
                <p className="quote__done" hidden role="status">
                  Đã nhận. Kỹ thuật SKV sẽ gọi lại cho bạn.
                </p>
                <p className="f__msg quote__loi" role="alert" hidden />
              </form>
            </div>
          </div>
        </section>
      </main>

      <aside className="float" aria-label="Liên hệ nhanh">
        <a className="float__btn float__zalo" href={zalo}>
          Zalo
        </a>
        <a className="float__btn float__tel" href={tel} aria-label={`Gọi ${lh.hotline}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" />
          </svg>
        </a>
      </aside>

      <footer className="foot">
        <div className="wrap">
          {menu.length ? (
            <nav className="foot__menu" aria-label="Các trang chính">
              <ul>
                {menu.map((m) =>
                  m.href ? (
                    <li key={m.href}>
                      <a href={m.href}>{m.nhan}</a>
                    </li>
                  ) : null,
                )}
              </ul>
            </nav>
          ) : null}
          {/* Fable F-02: Dịch vụ (phương án B nằm ở chân trang) có lối vào riêng; chính sách như chân trang trang con. */}
          {dh.mucChan
            .filter((m) => m.href && m.con.length)
            .map((m) => (
              <nav key={m.href} className="foot__menu foot__menu--phu" aria-label={m.nhan}>
                <ul>
                  <li>
                    <a href={m.href!}>{m.nhan}:</a>
                  </li>
                  {m.con.map((c) => (
                    <li key={c.href}>
                      <a href={c.href}>{c.nhan}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          {dh.chanTrang.length ? (
            <nav className="foot__menu foot__menu--phu" aria-label="Chính sách">
              <ul>
                {dh.chanTrang.map((c) => (
                  <li key={c.href}>
                    <a href={c.href}>{c.nhan}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          {lh.congTy ? (
            <p>
              SKV Lighting là thương hiệu của {lh.congTy}
              {lh.mst ? ` · MST ${lh.mst}` : ""}
            </p>
          ) : null}
          <p>
            {lh.truSo ? `Trụ sở: ${lh.truSo}` : ""}
            {lh.truSo && lh.vanPhong ? " · " : ""}
            {lh.vanPhong ? `Văn phòng: ${lh.vanPhong}` : ""}
          </p>
          <p className="foot__lh">
            <span>
              Hotline <a href={tel}>{lh.hotline}</a>
            </span>
            {lh.dienThoai ? (
              <>
                <span className="foot__sep"> · </span>
                <span>
                  Điện thoại <a href={soTel(lh.dienThoai)}>{lh.dienThoai}</a>
                </span>
              </>
            ) : null}
            <span className="foot__sep"> · </span>
            <span>
              <a href={`mailto:${lh.email}`}>{lh.email}</a>
            </span>
            <span className="foot__sep"> · </span>
            <span>
              <Link href="/lien-he/">Liên hệ</Link>
            </span>
          </p>
        </div>
      </footer>
      <KhoiDongCanh />
    </>
  );
}
