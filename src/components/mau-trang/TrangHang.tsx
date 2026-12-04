import Link from "next/link";

import { GiayPhongTo, NutXemGiay } from "@/components/GiayPhongTo";
import { JsonLd } from "@/components/JsonLd";
import { XemThemTieuBieu } from "@/components/XemThemTieuBieu";
import { phanPhoiHien, type CauHoi } from "@/fields/xacMinh";
import { chonAnhThietBi } from "@/lib/anhThietBi";
import { thuocNhom, trongPhamVi } from "@/lib/boLocSanPham";
import { docDuLieuLoc } from "@/lib/boLocMayChu";
import { docCayNhom, viTriNhom, type CayNhom } from "@/lib/cayNhom";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { docLienHe } from "@/lib/lienHe";
import { absolute } from "@/lib/site";

import { existsSync } from "node:fs";
import path from "node:path";

import { anhDau, laySanPhamCongKhai, layPayload, ngayVN, TheSanPham, type Ref } from "./chung";
import { KhoiBaiLienQuan, KhoiDuAnDung, KhoiTaiLieuHang } from "./KhoiLienQuan";
import { KhoiHoiDap } from "./KhoiHoiDap";
import s from "./mau-trang.module.css";
import h from "./hang.module.css";

/**
 * Trang hãng (Mạnh chốt 30/11): giúp khách hiểu thương hiệu, xem chứng nhận, sản phẩm tiêu biểu và tài liệu. Tìm/lọc toàn bộ
 * sản phẩm ở kho /san-pham/?hang=<hãng> (đã kiểm: kho nhận bộ lọc hãng từ URL).
 * Thứ tự: giới thiệu (trái ~60 %) + giấy chứng nhận (phải ~40 %) → điều hướng nhanh → tối đa 8 sản phẩm tiêu biểu (chọn trong
 * CMS: Thương hiệu → Sản phẩm tiêu biểu; trống thì không tự chọn) + "Xem toàn bộ N sản phẩm" → giải pháp → dự án → tài liệu
 * → bài viết → hỏi đáp. Khối không có dữ liệu thì không dựng. Không nút báo giá/liên hệ.
 */

type HoSo = { trangThai?: string | null; donViCap?: string | null; phamVi?: string | null; hieuLucTu?: string | null; hieuLucDen?: string | null; anhGiay?: unknown[] | null };
type ThuongHieuDoc = Parameters<typeof phanPhoiHien>[0] & {
  id: number;
  ten: string;
  slug: string;
  vaiTro?: string | null;
  huyHieu?: string | null;
  gioiThieu?: string | null;
  gioiThieuDayDu?: string | null;
  logoNenSang?: unknown;
  hoiDap?: CauHoi[] | null;
  hoSoPhanPhoi?: HoSo | null;
  sanPhamTieuBieu?: (number | { id: number })[] | null;
  anhGioiThieu?: { id?: string; anh?: { url?: string | null; width?: number | null; height?: number | null } | number | null; chuThich?: string | null; nguonUrl?: string | null }[] | null;
};
type HangThongSoGon = { ten?: string | null; giaTri?: string | null; donVi?: string | null };

/**
 * Dòng phụ dưới tên sản phẩm: sức tải của thiết bị, chỉ từ hàng thông số công khai (đã đối chiếu, nguồn hợp lệ), kèm đơn vị.
 * Ưu tiên sức tải cả thiết bị, rồi sức tải mỗi card; bỏ sức tải "mỗi cổng". Không có thì không hiện dòng phụ.
 */
function dongPhu(ts: HangThongSoGon[] | null | undefined): string | null {
  const ds = (ts ?? []).filter((x) => x.ten && x.giaTri?.trim());
  const laTai = (x: HangThongSoGon) => /sức tải|khả năng tải|dung lượng tải|tải tối đa/i.test(x.ten!);
  const moiCong = (x: HangThongSoGon) => /mỗi cổng|per port/i.test(x.ten!);
  const tai = ds.find((x) => laTai(x) && /thiết bị/i.test(x.ten!)) ?? ds.find((x) => laTai(x) && !moiCong(x));
  if (!tai) {
    // Fable 02/12: bộ xử lý dạng cắm card (H series) không có một con số "tải tối đa" → dùng số cổng Input tối đa trong cùng bảng
    // thông số công khai (thuật ngữ GLOSSARY.md). Không có thì không hiện dòng phụ (không tự điền).
    const vao = ds.find((x) => /^(số )?cổng (vào|input) tối đa$/i.test(x.ten!.trim()));
    const so = vao?.giaTri!.trim().match(/^(\d[\d.]*)/)?.[1];
    return so ? `Tối đa ${so} cổng Input` : null;
  }
  // Số điểm ảnh từ 1 triệu viết "x,y triệu pixel" (tối đa 2 chữ số lẻ, cắt bớt không làm tròn lên); dưới 1 triệu giữ số đầy đủ.
  // Giá trị có phần giải thích kèm (vd "10,4 triệu pixel – (W–H) 16384…") → chỉ lấy phần đầu. Không đổi giá trị kỹ thuật;
  // chỉ thống nhất chữ đơn vị "pixel" → "điểm ảnh" (rà 30/11).
  const gt = tai.giaTri!.trim().split(/\s+[–-]\s+|\s*\(|;/)[0].trim();
  const dv = (tai.donVi?.trim() ?? "").replace(/\bpixels?\b/i, "điểm ảnh");
  const moiCard = /mỗi card/i.test(tai.ten!);
  let v: string;
  const kichThuoc = /^(\d+)\s*[×x]\s*(\d+)/.exec(gt);
  if (kichThuoc) {
    // Sức tải dạng rộng × cao (card nhận, vd A10s Pro "512×512@60Hz"): giữ kích thước, điều kiện tần số/độ sâu màu để ở trang
    // sản phẩm.
    v = `Tải tối đa ${kichThuoc[1]} × ${kichThuoc[2]} điểm ảnh${moiCard ? " mỗi card" : ""}`;
  } else {
    let so = gt.replace(/\bpixels?\b/i, "điểm ảnh");
    let donVi = dv;
    if (/^\d+$/.test(gt) && /^điểm ảnh$/i.test(dv)) {
      const n = Number(gt);
      so = n >= 1_000_000 ? `${(Math.floor(n / 10_000) / 100).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} triệu` : dinhDangSo(n);
      donVi = "điểm ảnh";
    }
    v = `Tải tối đa ${so}${donVi ? ` ${donVi}` : ""}${moiCard ? " mỗi card" : ""}`;
  }
  return v.length > 44 ? `${v.slice(0, 43).trimEnd()}…` : v;
}

/** Giải pháp (nhóm thuộc cây "ứng dụng") có sản phẩm của hãng — chỉ nhóm đang xuất bản, kèm số sản phẩm. */
function giaiPhapCuaHang(cay: CayNhom, dsHang: Parameters<typeof thuocNhom>[0][]) {
  return [...cay.theoId.values()]
    .filter((n) => n.loaiNhom !== "khac" && cay.chuoiCha(n.id)[0]?.loaiNhom === "ung-dung" && cay.chuoiCha(n.id).length > 1)
    .map((n) => ({ ...n, so: dsHang.filter((sp) => thuocNhom(sp, cay, n.id)).length }))
    .filter((n) => n.so > 0)
    .sort((a, b) => b.so - a.so || a.thuTu - b.thuTu)
    .slice(0, 8);
}

const idCua = (x: number | { id: number }) => Number(typeof x === "object" ? x.id : x);

export async function TrangHang({ n }: { n: { id: number; ten: string; slug: string; moTa?: string | null; hoiDap?: CauHoi[] | null } }) {
  const payload = await layPayload();
  const lh = await docLienHe();
  const cay = await docCayNhom(payload);
  const { ds: tatCa, nc } = await docDuLieuLoc(cay, n.id);
  const dsHang = trongPhamVi(tatCa, nc);
  const tapHang = new Set(dsHang.map((x) => x.id));

  const th = (
    await payload.find({ collection: "thuong-hieu", where: { or: [{ slug: { equals: n.slug } }, { slug: { equals: n.slug.replace(/-mled$/, "") } }] }, limit: 1, depth: 1, overrideAccess: true })
  ).docs[0] as unknown as ThuongHieuDoc | undefined;

  // Sản phẩm thuộc hãng theo trường Thương hiệu (cùng cách đếm "Xem toàn bộ N" và bộ lọc kho ?hang=), cộng sản phẩm gắn nhóm hãng.
  const idsHangKho = new Set(th ? (nc.hangTheoSlug.get(th.slug)?.ids ?? []) : []);
  const theoHang = tatCa.filter((sp) => idsHangKho.has(Number(typeof sp.thuongHieu === "object" && sp.thuongHieu ? sp.thuongHieu.id : sp.thuongHieu)));
  const soKho = theoHang.length;
  for (const sp of theoHang) tapHang.add(sp.id);
  // Sản phẩm tiêu biểu: đúng thứ tự trong CMS, chỉ sản phẩm công khai của chính hãng, tối đa 8.
  const ids = (th?.sanPhamTieuBieu ?? []).map(idCua).filter((i) => tapHang.has(i)).slice(0, 8);
  const [spR, tsR] = await Promise.all([
    ids.length ? laySanPhamCongKhai({ id: { in: ids } }, 8, 1) : Promise.resolve({ docs: [], tong: 0 }),
    // Thông số đọc bằng quyền khách: hook afterRead chỉ trả hàng công khai có nguồn hợp lệ (src/lib/nguonHopLe.ts).
    ids.length
      ? payload.find({ collection: "san-pham", where: { id: { in: ids } }, limit: 8, depth: 1, overrideAccess: false, select: { thongSo: true, anhDanhSach: true } })
      : Promise.resolve({ docs: [] }),
  ]);
  const docs = ids.map((i) => spR.docs.find((x) => Number(x.id) === i)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const tsDs = tsR.docs as unknown as { id: number; thongSo?: HangThongSoGon[] | null; anhDanhSach?: { url?: string | null } | number | null }[];
  const tsTheoId = new Map(tsDs.map((x) => [Number(x.id), x.thongSo]));
  const anhDsTheoId = new Map(tsDs.map((x) => [Number(x.id), x.anhDanhSach && typeof x.anhDanhSach === "object" ? (x.anhDanhSach.url ?? null) : null]));
  const urlsAnh = (anh: unknown) => (Array.isArray(anh) ? anh : []).map((a) => (a && typeof a === "object" ? (a as { url?: string | null }).url : null)).filter((u): u is string => Boolean(u));
  // Ảnh lưới: "Ảnh danh sách" (chuẩn hóa 4:3 nền trắng) nếu có; không thì chọn ảnh thiết bị trong thư viện (contain, không cắt).
  const anhSp = await Promise.all(
    docs.map(async (x) => {
      const rieng = anhDsTheoId.get(Number(x.id));
      // URL Payload có tiền tố serverURL và "/" cuối (trailingSlash) — dùng đường dẫn tương đối.
      if (rieng) return { url: rieng.replace(/^https?:\/\/[^/]+/, "").replace(/\/$/, "") };
      const a = await chonAnhThietBi(urlsAnh(x.anh));
      return a ? { url: a.url, bienDoi: a.bienDoi } : null;
    }),
  );

  const spIds = dsHang.map((x) => x.id);
  const [soTaiLieu, soBai] = await Promise.all([
    th ? payload.count({ collection: "tai-lieu", where: { and: [{ hang: { equals: th.id } }, { file: { exists: true } }] }, overrideAccess: false }).then((r) => r.totalDocs) : Promise.resolve(0),
    spIds.length ? payload.count({ collection: "bai-viet", where: { sanPhamLienQuan: { in: spIds } }, overrideAccess: false }).then((r) => r.totalDocs) : Promise.resolve(0),
  ]);
  const giaiPhap = giaiPhapCuaHang(cay, dsHang);

  const coGiay = th ? phanPhoiHien(th) : false;
  const hs = th?.hoSoPhanPhoi;
  const giayGoc = coGiay ? (anhDau(hs?.anhGiay as Ref[] | undefined) as { url?: string; width?: number | null; height?: number | null; alt?: string | null } | null) : null;
  // 01/12: ảnh giấy tải lên Payload có URL kèm serverURL và "/" cuối (trailingSlash) — dùng đường dẫn tương đối như ảnh lưới.
  const giay = giayGoc?.url ? { ...giayGoc, url: giayGoc.url.replace(/^https?:\/\/[^/]+/, "").replace(/\/$/, "") } : giayGoc;
  const quanHe = coGiay && hs?.phamVi ? hs.phamVi : th?.vaiTro === "nha-phan-phoi-chinh-thuc" ? `${th.huyHieu?.trim() || "Phân phối chính hãng"} ${th.ten}` : null;

  const slugLogo = (th?.slug ?? n.slug).replace(/-mled$/, "");
  const logoSang =
    anhDau([th?.logoNenSang])?.url ??
    (slugLogo === "skv" ? "/images/brand/skv-logo-chinh-thuc.svg" : null) ??
    (/^[a-z0-9-]+$/.test(slugLogo) && existsSync(path.join(process.cwd(), "public", "images", "brands", "logos", `${slugLogo}-light.png`)) ? `/images/brands/logos/${slugLogo}-light.png` : null);
  const gioiThieu = th?.gioiThieu?.trim() || n.moTa || null;
  const gioiThieuDayDu = th?.gioiThieuDayDu?.trim() || null;
  // Ảnh giới thiệu hãng (Mạnh 30/11): ảnh hãng công bố — URL Payload bỏ tiền tố serverURL và "/" cuối.
  const anhHang = (th?.anhGioiThieu ?? [])
    .map((x) => ({ ...x, a: x.anh && typeof x.anh === "object" ? x.anh : null }))
    .filter((x) => x.a?.url && x.chuThich)
    .map((x) => ({ id: x.id, url: x.a!.url!.replace(/^https?:\/\/[^/]+/, "").replace(/\/$/, ""), w: x.a!.width, h: x.a!.height, chuThich: x.chuThich!, nguonUrl: x.nguonUrl }));
  const viTri = viTriNhom(cay, n.id);
  const url = absolute(duongDanChuan(n.slug));
  // Kho Sản phẩm đã lọc sẵn hãng (tham số hang theo slug thương hiệu — BOE: nhóm boe-mled, thương hiệu boe).
  const khoHang = th && nc.hangTheoSlug.has(th.slug) ? `/san-pham/?hang=${encodeURIComponent(th.slug)}` : null;
  // Số trên liên kết đếm đúng như kho đếm khi lọc hãng (theo thương hiệu của sản phẩm) — hai nơi luôn cùng một số.

  const dieuHuong = [
    ...(docs.length || khoHang ? [{ href: "#san-pham", nhan: "Sản phẩm" }] : []),
    ...(giaiPhap.length ? [{ href: "#giai-phap-hang", nhan: "Giải pháp" }] : []),
    ...(soTaiLieu ? [{ href: "#tai-lieu-hang", nhan: "Tài liệu" }] : []),
    ...(soBai ? [{ href: "#bai-lien-quan-nhom", nhan: "Bài viết" }] : []),
  ];
  const chuThichGiay = [hs?.phamVi, hs?.donViCap && `Cấp bởi ${hs.donViCap}`, hs?.hieuLucTu && hs?.hieuLucDen ? `Hiệu lực ${ngayVN(hs.hieuLucTu)} – ${ngayVN(hs.hieuLucDen)}` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <main className="container">
      <JsonLd
        nodes={[
          {
            "@type": "CollectionPage",
            "@id": `${url}#nhom`,
            name: n.ten,
            url,
            ...(docs.length
              ? { mainEntity: { "@type": "ItemList", numberOfItems: docs.length, itemListElement: docs.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: absolute(duongDanChuan(x.slug)), name: x.ten })) } }
              : {}),
          },
        ]}
      />
      <div className={`${s.dau} ${h.vo}`}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/" prefetch={false}>
                Trang chủ
              </Link>
            </li>
            {viTri.map((v) => (
              <li key={v.href}>
                <a href={v.href}>{v.ten}</a>
              </li>
            ))}
            <li aria-current="page">{n.ten}</li>
          </ol>
        </nav>
        <div className={`${h.dauHai} ${giay?.url ? h.coGiay : ""}`}>
          <div className={h.cotChu}>
            {logoSang ? (
              // eslint-disable-next-line @next/next/no-img-element -- logo tĩnh nền sáng
              <img className={h.logoNho} src={logoSang} alt={`Logo ${n.ten}`} decoding="async" />
            ) : null}
            <h1 className={h.ten}>{n.ten}</h1>
            {gioiThieu ? <p className={h.moTa}>{gioiThieu}</p> : null}
            {gioiThieuDayDu ? (
              // Giới thiệu hãng đầy đủ (Mạnh 30/11), đóng sẵn; HTML đã làm sạch khi lưu.
              <details className={h.docThem}>
                <summary>Tìm hiểu thêm về {n.ten}</summary>
                <div className={h.noiDungDayDu} dangerouslySetInnerHTML={{ __html: gioiThieuDayDu }} />
                {anhHang.length ? (
                  <ul className={h.dsAnhHang} aria-label={`Ảnh ${n.ten} công bố`}>
                    {anhHang.map((x) => (
                      <li key={x.id ?? x.url}>
                        <figure>
                          <a href={x.url} className={h.anhHang}>
                            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh hãng trong thư viện media */}
                            <img src={x.url} alt={x.chuThich} width={x.w ?? undefined} height={x.h ?? undefined} loading="lazy" decoding="async" />
                          </a>
                          <figcaption>
                            {x.chuThich}
                            {x.nguonUrl ? (
                              <>
                                {" · "}
                                <a href={x.nguonUrl} rel="noopener nofollow">
                                  Nguồn: {n.ten}
                                </a>
                              </>
                            ) : null}
                          </figcaption>
                        </figure>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </details>
            ) : null}
            {quanHe ? (
              // Rà 30/11 (lượt cuối): ba phần tách rõ — danh nghĩa (tiếng Việt theo giấy, bỏ nguyên văn tiếng Anh trong ngoặc),
              // ngày hiệu lực (từ hồ sơ đã xác minh), "Xem chứng nhận". Nguyên văn tiếng Anh vẫn có trong chú thích hộp xem giấy.
              <ul className={h.doiTac}>
                <li className={h.doiTacTen}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12.5 10 17 19 7" />
                  </svg>
                  {quanHe.replace(/\s*\([^)]*\)\s*$/, "")}
                </li>
                {coGiay && hs?.hieuLucDen ? <li className={h.hieuLuc}>Hiệu lực đến {ngayVN(hs.hieuLucDen)}</li> : null}
                {giay?.url ? (
                  <li>
                    <NutXemGiay id="giay-chung-nhan" />
                  </li>
                ) : null}
                {/* Fable 02/12: tên trên giấy là pháp nhân (Hồ Gia) — nói rõ đó là SKV Lighting, theo thông tin doanh nghiệp ở chân trang. */}
                {coGiay && giay?.url && lh.congTy ? <li className={h.phapNhan}>Giấy cấp cho {lh.congTy} (SKV Lighting)</li> : null}
              </ul>
            ) : null}
            {dieuHuong.length > 1 ? (
              <nav className={h.nhanh} aria-label={`Trên trang ${n.ten}`}>
                <ul>
                  {dieuHuong.map((d) => (
                    <li key={d.href}>
                      <a href={d.href}>{d.nhan}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}
          </div>
          {giay?.url ? (
            <figure className={h.giayLon}>
              <GiayPhongTo id="giay-chung-nhan" src={giay.url} w={giay.width} h={giay.height} alt={giay.alt || `Giấy chứng nhận ${n.ten}`} chuThich={chuThichGiay} />
            </figure>
          ) : null}
        </div>
      </div>

      {docs.length || khoHang ? (
        <section id="san-pham" className={h.khoiSpHang} aria-labelledby="tieu-de-sp">
          <div className={h.dauKhoiHang}>
            <h2 id="tieu-de-sp" className={h.tieuDeVua}>
              {docs.length ? `Sản phẩm ${n.ten} tiêu biểu` : `Sản phẩm ${n.ten}`}
            </h2>
            {khoHang ? (
              <a className={h.xemKho} href={khoHang}>
                Xem toàn bộ {dinhDangSo(soKho)} sản phẩm {n.ten} <span aria-hidden="true">→</span>
              </a>
            ) : null}
          </div>
          {docs.length ? (
            <XemThemTieuBieu soHien={4} tong={docs.length}>
              {docs.map((x, i) => (
                <TheSanPham key={x.id} sp={x} anhChon={anhSp[i]} som={i < 4} phu={dongPhu(tsTheoId.get(Number(x.id)))} />
              ))}
            </XemThemTieuBieu>
          ) : null}
        </section>
      ) : null}

      {giaiPhap.length ? (
        <section className={h.khoiHang} aria-labelledby="giai-phap-hang">
          <div className={h.dauKhoiHang}>
            <h2 id="giai-phap-hang" className={h.tieuDeVua}>
              Giải pháp có dùng {n.ten}
            </h2>
          </div>
          <ul className={h.dsGiaiPhap}>
            {giaiPhap.map((g) => (
              <li key={g.id}>
                <a href={duongDanChuan(g.slug)}>
                  <span>{g.ten}</span>
                  <span className={h.soNho}>{dinhDangSo(g.so)} sản phẩm</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <KhoiDuAnDung spIds={spIds} tieuDe={`Dự án dùng ${n.ten}`} />
      {th ? <KhoiTaiLieuHang hangId={Number(th.id)} tenHang={n.ten} gioiHan={6} gon /> : null}
      <KhoiBaiLienQuan spIds={spIds} id="bai-lien-quan-nhom" tieuDe={`Bài viết về ${n.ten}`} xemThem={`/tim-kiem/?q=${encodeURIComponent(n.ten)}&loai=bai-viet`} gon />
      <KhoiHoiDap ds={[...(n.hoiDap ?? []), ...(th?.hoiDap ?? [])]} />
    </main>
  );
}
