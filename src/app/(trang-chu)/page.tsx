import config from "@payload-config";
import { connection } from "next/server";
import { getPayload } from "payload";

import { ChanTrang } from "@/components/ChanTrang";
import { JsonLd } from "@/components/JsonLd";
import { NutNoi } from "@/components/NutNoi";
import { KhoiDongCanh } from "@/components/trang-chu/KhoiDongCanh";
import { ANH_NHOM } from "@/lib/anhNhom";
import { linkZalo, soTel, type LienHeDuLieu } from "@/globals/LienHe";
import type { TrangChuDuLieu } from "@/globals/TrangChu";
import { duongDanChuan, khoaTra } from "@/lib/chuanHoaUrl";
import { docDieuHuong } from "@/lib/dieuHuong";
import { laTuyenCoDinhDaDung } from "@/lib/tuyenDanhRieng";
import { nutToChuc, nutWebsite } from "@/lib/duLieuCauTruc";

/**
 * Trang chủ "từng cảnh" (T054–T056) — chuyển từ bản duyệt v17 (docs/dau-vao.md). Server Component dựng toàn bộ chữ từ
 * global TrangChu / LienHe và đối tác từ ThuongHieu `hienTrangChu`; KhoiDongCanh (client) chạy canvas/video.
 * Không JavaScript: đủ chữ, ảnh tĩnh, gọi/Zalo/báo giá.
 * Sắp lại 23/11 (người dùng): mở đầu → 6 nhóm sản phẩm → màn LED (mô phỏng) → đèn sân khấu → công trình tiêu biểu → đối tác
 * → liên hệ ngắn. Form đầy đủ ở /bao-gia/; tin tức và quy trình ở trang riêng; bộ xử lý, hiệu ứng, tuyết, bong bóng gộp
 * vào lưới nhóm sản phẩm.
 * Chờ dữ liệu trên máy chủ rồi mới gửi HTML (không Suspense) — nội dung có sẵn khi tắt JavaScript.
 */
export const instant = false;

/** Logo đối tác của bản duyệt (khi hãng chưa có logo tải lên trong CMS). */
const LOGO_BAN_DUYET: Record<string, string> = Object.fromEntries(
  ["boe", "novastar", "pixelhue", "ledman", "muxwave", "gloshine", "yellow-river", "djpower", "magnimage", "filmbase"].map((s) => [s, `/trang-chu/logo/${s}.png`]),
);

type HangTC = { id: number; ten: string; slug: string; logoNenToi?: { url?: string | null } | number | null };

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
  // Sáu nhóm sản phẩm chính: lấy từ menu Sản phẩm trong CMS (cùng nguồn với menu và trang /san-pham/), ảnh theo ANH_NHOM.
  const nhomSp = (dh.muc.find((m) => m.href === "/san-pham/")?.con ?? []).slice(0, 6);
  // Chỉ hiện liên kết khi đích đang sống (tuyến cố định đã dựng hoặc có trong bảng Đường dẫn) — Codex P4-15. Tra theo URL
  // HIỆU LỰC (sau khi áp mặc định) và cùng cách chuẩn hóa với proxy (khoaTra: giải mã, NFC, bỏ / thừa).
  const dichCT = tc.lienKetCongTrinh || "/cong-trinh/";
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
  const MENU_TREN = dh.muc
    .filter((m): m is typeof m & { href: string } => Boolean(m.href))
    .map((m) => ({ nhan: m.nhan, url: m.href, phan: PHAN_THEO_URL[m.href] ?? "" }));
  const ungVien = [...MENU_TREN.map((m) => m.url), dichCT, dichManLed, dichDen, "/san-pham/", "/bao-gia/", ...nhomSp.map((n) => n.href), ...congTrinh.map((c) => c.url)]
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
  const lkSp = lk("/san-pham/");
  const lkBaoGia = lk("/bao-gia/") ?? "/bao-gia/";
  // Công trình tiêu biểu: 4 công trình đầu trong CMS, ảnh lớn, đứng yên (thay dải ảnh chạy ngang).
  const ctTieuBieu = congTrinh.filter((c) => c.anh).slice(0, 4);

  return (
    <>
      <JsonLd nodes={[nutToChuc(lh), nutWebsite()]} />
      <a className="skip" href="#bao-gia">
        Chuyển đến phần liên hệ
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
          <a className="btn btn--primary nav__cta" href={lkBaoGia}>
            Nhận báo giá
          </a>
        </div>
      </header>

      <main id="main">
        {/* 1 · Mở đầu: video màn LED, một tiêu đề, một câu, hai nút */}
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
            <div className="cp cp--hero on">
              <div className="scrim scrim--hero" />
              <div className="copy hero__copy">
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
                  {lkSp ? (
                    <a className="btn btn--primary" href={lkSp}>
                      Xem sản phẩm
                    </a>
                  ) : null}
                  <a className={`btn ${lkSp ? "btn--ghost" : "btn--primary"}`} href={lkBaoGia}>
                    Nhận báo giá
                  </a>
                </div>
              </div>
            </div>
          </div>
          <img className="tinh tinh--wide" src="/trang-chu/hoi-truong-poster.webp" width={1920} height={1080} alt="Hội trường có màn hình LED lớn đang chiếu cảnh dưới biển" loading="lazy" />
        </section>

        {/* 2 · Sáu nhóm sản phẩm: ảnh + tên, tới danh mục (gộp bộ xử lý, hiệu ứng, tuyết, bong bóng) */}
        {nhomSp.length ? (
          <section className="flow flow--nhom" id="san-pham" aria-labelledby="tieu-de-san-pham">
            <div className="wrap head-row rv">
              <h2 id="tieu-de-san-pham">Sản phẩm</h2>
              {lkSp ? (
                <a className="more" href={lkSp}>
                  Tất cả sản phẩm ›
                </a>
              ) : null}
            </div>
            <ul className="wrap nhom rv">
              {nhomSp.map((n) => {
                const a = ANH_NHOM[n.href.replace(/^\/|\/$/g, "")];
                const dich = lk(n.href);
                const ben = (
                  <>
                    <span className={`nhom__anh${a?.kieu === "vat" ? " nhom__anh--vat" : ""}`}>
                      {a ? <img src={a.src} width={a.w} height={a.h} alt="" loading="lazy" decoding="async" style={a.viTri ? { objectPosition: a.viTri } : undefined} /> : null}
                    </span>
                    <span className="nhom__ten">{n.nhan}</span>
                    {n.con.length ? (
                      <span className="nhom__con">
                        {n.con
                          .slice(0, 3)
                          .map((c) => c.nhan)
                          .join(" · ")}
                      </span>
                    ) : null}
                  </>
                );
                return <li key={n.href}>{dich ? <a href={dich}>{ben}</a> : <div className="nhom__o">{ben}</div>}</li>;
              })}
            </ul>
          </section>
        ) : null}

        {/* 3 · Màn hình LED: mô phỏng điểm ảnh, gọn; phần giải thích dài trong "Tìm hiểu thêm" */}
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
                <h2>Màn hình LED</h2>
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
                  <details className="pitch__them">
                    <summary>Tìm hiểu thêm</summary>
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
                  </details>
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

        {/* 4 · Đèn sân khấu: cuộn tới thì đèn tự bật (~5 s, một lần), xong giữ cảnh sáng */}
        <section className="sc sc--stage" id="den-san-khau">
          <div className="sc__stage">
            <div className="media" aria-hidden="true">
              <img className="stage__img" src="/trang-chu/san-khau-den.webp" width={1600} height={1191} alt="" />
              <canvas className="stage__fx" />
            </div>
            <NutDung className="nut-dung nut-dung--canh" />
            <div className="cp cp--stage">
              <div className="scrim scrim--hero" />
              <div className="copy">
                <h2>Đèn sân khấu</h2>
                {lk(dichDen) ? (
                  <a className="more" href={lk(dichDen)!}>
                    Xem đèn sân khấu ›
                  </a>
                ) : null}
              </div>
            </div>
          </div>
          <img className="tinh tinh--wide" src="/trang-chu/san-khau-den.webp" width={1600} height={1191} alt="Giàn đèn beam trên khung truss chiếu xuống sàn diễn trong nhà thi đấu" loading="lazy" />
        </section>

        {/* 5 · Công trình tiêu biểu: 4 công trình, ảnh lớn, đứng yên */}
        {ctTieuBieu.length ? (
          <section className="flow flow--work" id="cong-trinh" aria-labelledby="tieu-de-cong-trinh">
            <div className="wrap head-row rv">
              <h2 id="tieu-de-cong-trinh">Công trình tiêu biểu</h2>
            </div>
            <ul className="wrap ct rv">
              {ctTieuBieu.map((c, i) => {
                const dich = lk(c.url) || lkCT;
                const ben = (
                  <>
                    <img src={c.anh} width={560} height={420} alt="" loading="lazy" decoding="async" />
                    <span>{c.ten}</span>
                  </>
                );
                return <li key={i}>{dich ? <a href={dich}>{ben}</a> : <div className="ct__o">{ben}</div>}</li>;
              })}
            </ul>
            {lkCT ? (
              <div className="wrap ct__chan rv">
                <a className="btn btn--ghost" href={lkCT}>
                  Xem tất cả công trình
                </a>
              </div>
            ) : null}
          </section>
        ) : null}

        {/* 6 · Đối tác: một hàng logo */}
        {doiTac.length ? (
          <section className="flow flow--doi-tac" id="doi-tac" aria-labelledby="tieu-de-doi-tac">
            <div className="wrap rv">
              <h2 id="tieu-de-doi-tac">Đối tác chính thức</h2>
              <ul className="logos logos--hang">
                {doiTac.map((h) => (
                  <li key={h.ten}>
                    <img src={h.logo} alt={h.ten} loading="lazy" />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        {/* 7 · Liên hệ ngắn: gọi, Zalo, nhận báo giá (form đầy đủ ở /bao-gia/) */}
        <section className="flow flow--close" id="bao-gia" aria-labelledby="tieu-de-lien-he">
          <div className="wrap lien-he rv">
            <div className="lien-he__chu">
              <h2 id="tieu-de-lien-he">{tc.tieuDeBaoGia || "Bắt đầu dự án của bạn."}</h2>
              <p>{tc.doanBaoGia || "Gọi hotline, nhắn Zalo hoặc gửi yêu cầu để nhận báo giá."}</p>
            </div>
            <p className="lien-he__nut">
              <a className="btn btn--primary" href={lkBaoGia}>
                Nhận báo giá
              </a>
              <a className="btn btn--ghost" href={tel}>
                Gọi {lh.hotline}
              </a>
              <a className="btn btn--ghost" href={zalo}>
                Nhắn Zalo
              </a>
            </p>
          </div>
        </section>
      </main>

      {/* Người dùng 22/11: Zalo nổi bên phải có hộp nhắn; chân trang gọn theo bố cục Apple, dùng chung với trang con. */}
      <NutNoi className="float" tel={tel} hotline={lh.hotline} zalo={lh.zalo} zaloUrl={zalo} />
      <ChanTrang lh={lh} dh={dh} toi />
      <KhoiDongCanh />
    </>
  );
}
