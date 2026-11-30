import Link from "next/link";
import { notFound } from "next/navigation";

import { BoLocHang } from "@/components/BoLocHang";
import { GiayPhongTo, NutXemGiay } from "@/components/GiayPhongTo";
import { JsonLd } from "@/components/JsonLd";
import { phanPhoiHien, type CauHoi } from "@/fields/xacMinh";
import { chonAnhThietBi } from "@/lib/anhThietBi";
import { chuoiHang, docThamSoHang, MOI_TRANG_HANG, tinhLocHang } from "@/lib/boLocHang";
import { sapXep, thuocNhom, trongPhamVi } from "@/lib/boLocSanPham";
import { docDuLieuLoc } from "@/lib/boLocMayChu";
import { docCayNhom, viTriNhom, type CayNhom } from "@/lib/cayNhom";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { tongSoTrang } from "@/lib/phanTrang";
import { absolute } from "@/lib/site";

import { existsSync } from "node:fs";
import path from "node:path";

import { anhDau, laySanPhamCongKhai, layPayload, ngayVN, TheSanPham, type Ref } from "./chung";
import { KhoiBaiLienQuan, KhoiDuAnDung, KhoiTaiLieuHang } from "./KhoiLienQuan";
import { KhoiHoiDap } from "./KhoiHoiDap";
import s from "./mau-trang.module.css";
import h from "./hang.module.css";

/**
 * Trang hãng (30/11, Mạnh: mẫu NovaStar). Thứ tự: giới thiệu ngắn + giấy chứng nhận → điều hướng nhanh → tìm mã, lọc (Loại
 * thiết bị, Dòng sản phẩm), lưới 16 sản phẩm, phân trang → giải pháp liên quan → dự án (khi có) → tài liệu → bài viết → hỏi đáp.
 * Khối nào không có dữ liệu thì không dựng, mục tương ứng ở điều hướng nhanh cũng không hiện. Không nút báo giá/liên hệ.
 * Trang nhóm và trang giải pháp vẫn dùng TrangNhomSanPham — tách riêng để sửa trang hãng không ảnh hưởng các mẫu đã duyệt.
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
};
type HangThongSoGon = { ten?: string | null; giaTri?: string | null; donVi?: string | null };

/**
 * Dòng phụ dưới tên sản phẩm: sức tải của thiết bị (thông số giúp phân biệt model bộ xử lý, card), chỉ từ hàng thông số công
 * khai (đã đối chiếu, nguồn hợp lệ), kèm đơn vị. Ưu tiên sức tải cả thiết bị, rồi sức tải mỗi card; bỏ sức tải "mỗi cổng".
 * Không có thì không hiện dòng phụ.
 */
function dongPhu(ts: HangThongSoGon[] | null | undefined): string | null {
  const ds = (ts ?? []).filter((x) => x.ten && x.giaTri?.trim());
  const laTai = (x: HangThongSoGon) => /sức tải|khả năng tải|dung lượng tải|tải tối đa/i.test(x.ten!);
  const moiCong = (x: HangThongSoGon) => /mỗi cổng|per port/i.test(x.ten!);
  const tai = ds.find((x) => laTai(x) && /thiết bị/i.test(x.ten!)) ?? ds.find((x) => laTai(x) && !moiCong(x));
  if (!tai) return null;
  // Thống nhất cách viết (rà 30/11): số điểm ảnh từ 1 triệu trở lên viết "x,y triệu pixel" (tối đa 2 chữ số lẻ, cắt bớt không
  // làm tròn lên); dưới 1 triệu giữ số đầy đủ có dấu chấm nghìn.
  const gt = tai.giaTri!.trim();
  const dv = tai.donVi?.trim() ?? "";
  let so = gt;
  let donVi = dv;
  if (/^\d+$/.test(gt) && /^pixel$/i.test(dv)) {
    const n = Number(gt);
    so = n >= 1_000_000 ? `${(Math.floor(n / 10_000) / 100).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} triệu` : dinhDangSo(n);
    donVi = "pixel";
  }
  const v = `Tải tối đa ${so}${donVi ? ` ${donVi}` : ""}${/mỗi card/i.test(tai.ten!) ? " mỗi card" : ""}`;
  return v.length > 44 ? `${v.slice(0, 43).trimEnd()}…` : v;
}

/** Giải pháp (nhóm thuộc cây "ứng dụng") có sản phẩm của hãng — chỉ nhóm đang xuất bản (cây nhóm đã lọc), kèm số sản phẩm. */
function giaiPhapCuaHang(cay: CayNhom, dsHang: Parameters<typeof thuocNhom>[0][]) {
  return [...cay.theoId.values()]
    .filter((n) => n.loaiNhom !== "khac" && cay.chuoiCha(n.id)[0]?.loaiNhom === "ung-dung" && cay.chuoiCha(n.id).length > 1)
    .map((n) => ({ ...n, so: dsHang.filter((sp) => thuocNhom(sp, cay, n.id)).length }))
    .filter((n) => n.so > 0)
    .sort((a, b) => b.so - a.so || a.thuTu - b.thuTu)
    .slice(0, 8);
}

export async function TrangHang({ n, loc }: { n: { id: number; ten: string; slug: string; moTa?: string | null; hoiDap?: CauHoi[] | null }; loc?: Record<string, string | string[] | undefined> }) {
  const payload = await layPayload();
  const cay = await docCayNhom(payload);
  const { ds: tatCa, nc } = await docDuLieuLoc(cay, n.id);
  const dsHang = trongPhamVi(tatCa, nc);
  const lc = tinhLocHang(dsHang, docThamSoHang(loc ?? {}), cay, n.id);
  const dangLoc = Boolean(lc.t.loai || lc.t.dong || lc.t.q);
  const soTrang = tongSoTrang(lc.kq.length, MOI_TRANG_HANG);
  if (!dangLoc && lc.t.trang > soTrang) notFound();
  const trang = Math.min(lc.t.trang, soTrang);
  const ids = sapXep(lc.kq, nc)
    .slice((trang - 1) * MOI_TRANG_HANG, trang * MOI_TRANG_HANG)
    .map((x) => x.id);

  const [th, spR, tsR] = await Promise.all([
    payload
      .find({ collection: "thuong-hieu", where: { or: [{ slug: { equals: n.slug } }, { slug: { equals: n.slug.replace(/-mled$/, "") } }] }, limit: 1, depth: 1, overrideAccess: true })
      .then((r) => r.docs[0] as unknown as ThuongHieuDoc | undefined),
    ids.length ? laySanPhamCongKhai({ id: { in: ids } }, MOI_TRANG_HANG, 1) : Promise.resolve({ docs: [], tong: 0 }),
    // Thông số đọc bằng quyền khách: hook afterRead chỉ trả hàng công khai có nguồn hợp lệ (src/lib/nguonHopLe.ts).
    ids.length
      ? payload.find({ collection: "san-pham", where: { id: { in: ids } }, limit: MOI_TRANG_HANG, depth: 1, overrideAccess: false, select: { thongSo: true, thuongHieu: true, anhDanhSach: true } })
      : Promise.resolve({ docs: [] }),
  ]);
  const docs = ids.map((i) => spR.docs.find((x) => Number(x.id) === i)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const tsDs = tsR.docs as unknown as { id: number; thongSo?: HangThongSoGon[] | null; anhDanhSach?: { url?: string | null } | number | null }[];
  const tsTheoId = new Map(tsDs.map((x) => [Number(x.id), x.thongSo]));
  const anhDsTheoId = new Map(tsDs.map((x) => [Number(x.id), x.anhDanhSach && typeof x.anhDanhSach === "object" ? (x.anhDanhSach.url ?? null) : null]));
  const urlsAnh = (anh: unknown) => (Array.isArray(anh) ? anh : []).map((a) => (a && typeof a === "object" ? (a as { url?: string | null }).url : null)).filter((u): u is string => Boolean(u));
  // Ảnh lưới: chọn ảnh thiết bị dễ nhận (chonAnhThietBi, không đổi thứ tự ảnh của trang chi tiết); luôn contain — giữ trọn
  // thiết bị, không cắt phủ khung.
  // Có "Ảnh danh sách" (đã chuẩn hóa 4:3 nền trắng, thiết bị cắt sát) thì dùng nguyên ảnh đó, không phóng thêm.
  const anhSp = await Promise.all(docs.map(async (x) => {
    const rieng = anhDsTheoId.get(Number(x.id));
    // URL Payload có tiền tố serverURL (bản local khác cổng) và "/" cuối do trailingSlash — dùng đường dẫn tương đối, bỏ "/" cuối.
    if (rieng) return { url: rieng.replace(/^https?:\/\/[^/]+/, "").replace(/\/$/, "") };
    const a = await chonAnhThietBi(urlsAnh(x.anh));
    return a ? { url: a.url, bienDoi: a.bienDoi } : null;
  }));

  const spIds = dsHang.map((x) => x.id);
  const [soTaiLieu, soBai] = await Promise.all([
    th ? payload.count({ collection: "tai-lieu", where: { and: [{ hang: { equals: th.id } }, { file: { exists: true } }] }, overrideAccess: false }).then((r) => r.totalDocs) : Promise.resolve(0),
    spIds.length ? payload.count({ collection: "bai-viet", where: { sanPhamLienQuan: { in: spIds } }, overrideAccess: false }).then((r) => r.totalDocs) : Promise.resolve(0),
  ]);
  const giaiPhap = giaiPhapCuaHang(cay, dsHang);

  const coGiay = th ? phanPhoiHien(th) : false;
  const hs = th?.hoSoPhanPhoi;
  const giay = coGiay ? anhDau(hs?.anhGiay as Ref[] | undefined) : null;
  const giayKt = giay as { url?: string; width?: number | null; height?: number | null; alt?: string | null } | null;
  const quanHe = coGiay && hs?.phamVi ? hs.phamVi : th?.vaiTro === "nha-phan-phoi-chinh-thuc" ? `${th.huyHieu?.trim() || "Phân phối chính hãng"} ${th.ten}` : null;

  const slugLogo = (th?.slug ?? n.slug).replace(/-mled$/, "");
  const logoSang =
    anhDau([th?.logoNenSang])?.url ??
    (slugLogo === "skv" ? "/images/brand/skv-logo-cam.svg" : null) ??
    (/^[a-z0-9-]+$/.test(slugLogo) && existsSync(path.join(process.cwd(), "public", "images", "brands", "logos", `${slugLogo}-light.png`)) ? `/images/brands/logos/${slugLogo}-light.png` : null);
  const gioiThieu = th?.gioiThieu?.trim() || n.moTa || null;
  const gioiThieuDayDu = th?.gioiThieuDayDu?.trim() || null;
  const viTri = viTriNhom(cay, n.id);
  const goc = duongDanChuan(n.slug);
  const url = absolute(goc);
  const lienKet = (k: number) => goc + chuoiHang({ ...lc.t, trang: k }) + "#san-pham";

  const dieuHuong = [
    { href: "#san-pham", nhan: "Sản phẩm" },
    ...(giaiPhap.length ? [{ href: "#giai-phap-hang", nhan: "Giải pháp" }] : []),
    ...(soTaiLieu ? [{ href: "#tai-lieu-hang", nhan: "Tài liệu" }] : []),
    ...(soBai ? [{ href: "#bai-lien-quan-nhom", nhan: "Bài viết" }] : []),
  ];

  return (
    <main className="container">
      <JsonLd
        nodes={[
          {
            "@type": "CollectionPage",
            "@id": `${url}#nhom`,
            name: n.ten,
            url,
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: lc.kq.length,
              itemListElement: docs.map((x, i) => ({ "@type": "ListItem", position: (trang - 1) * MOI_TRANG_HANG + i + 1, url: absolute(duongDanChuan(x.slug)), name: x.ten })),
            },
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
        <div className={`${h.dauHang} ${giayKt?.url ? h.coGiay : ""}`}>
          <div className={h.dau}>
            {logoSang ? (
              <span className={h.logo}>
                {/* eslint-disable-next-line @next/next/no-img-element -- logo tĩnh nền sáng */}
                <img src={logoSang} alt={`Logo ${n.ten}`} decoding="async" />
              </span>
            ) : null}
            <div className={logoSang ? h.chu : undefined}>
              <h1 className={h.ten}>{n.ten}</h1>
              {gioiThieu ? <p className={h.moTa}>{gioiThieu}</p> : null}
              {gioiThieuDayDu ? (
                // Mạnh 30/11: giới thiệu hãng đầy đủ, đóng sẵn để danh sách sản phẩm lên sớm; HTML đã làm sạch khi lưu.
                <details className={h.docThem}>
                  <summary>Tìm hiểu thêm về {n.ten}</summary>
                  <div className={h.noiDungDayDu} dangerouslySetInnerHTML={{ __html: gioiThieuDayDu }} />
                </details>
              ) : null}
              <p className={h.soLieu}>
                <span>
                  <b>{dinhDangSo(lc.tong)}</b> sản phẩm tại SKV
                </span>
                {quanHe ? (
                  <span className={h.phanPhoi}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 12.5 10 17 19 7" />
                    </svg>
                    <span>
                      {quanHe}
                      {coGiay && hs?.hieuLucDen ? <span className={h.hieuLuc}> · hiệu lực đến {ngayVN(hs.hieuLucDen)}</span> : null}
                      {giayKt?.url ? (
                        <>
                          {" · "}
                          <NutXemGiay id="giay-chung-nhan" />
                        </>
                      ) : null}
                    </span>
                  </span>
                ) : null}
              </p>
            </div>
          </div>
          {giayKt?.url ? (
            <figure className={h.giay}>
              <GiayPhongTo
                id="giay-chung-nhan"
                src={giayKt.url}
                w={giayKt.width}
                h={giayKt.height}
                alt={giayKt.alt || `Giấy chứng nhận ${n.ten}`}
                chuThich={[hs?.phamVi, hs?.donViCap && `Cấp bởi ${hs.donViCap}`, hs?.hieuLucTu && hs?.hieuLucDen ? `Hiệu lực ${ngayVN(hs.hieuLucTu)} – ${ngayVN(hs.hieuLucDen)}` : null].filter(Boolean).join(" · ")}
              />
            </figure>
          ) : null}
        </div>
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

      <section id="san-pham" className={h.khoiSpHang} aria-labelledby="tieu-de-sp">
        <div className={s.dauKhoi}>
          <h2 id="tieu-de-sp" className={h.tieuDeVua}>
            Sản phẩm {n.ten}
          </h2>
        </div>
        <BoLocHang goc={goc} q={lc.t.q} loai={lc.t.loai} dong={lc.t.dong} dsLoai={lc.loai} dsDong={lc.dong} tenHang={n.ten} />
        <div className={h.trangThai}>
          <p role="status" aria-live="polite">
            {dangLoc ? (
              <>
                <b>{dinhDangSo(lc.kq.length)}</b> / {dinhDangSo(lc.tong)} sản phẩm
                {lc.t.q ? <> khớp “{lc.t.q}”</> : null}
              </>
            ) : (
              <>
                <b>{dinhDangSo(lc.tong)}</b> sản phẩm
              </>
            )}
            {soTrang > 1 ? ` · trang ${trang}/${soTrang}` : ""}
          </p>
          {dangLoc ? (
            <a className={h.xoaLoc} href={`${goc}#san-pham`}>
              Xóa bộ lọc
            </a>
          ) : null}
        </div>
        {docs.length ? (
          <div className={`${s.luoi} ${h.luoiHang}`}>
            {docs.map((x, i) => (
              <TheSanPham key={x.id} sp={x} anhChon={anhSp[i]} som={i < 4} phu={dongPhu(tsTheoId.get(Number(x.id)))} />
            ))}
          </div>
        ) : (
          <div className={h.rong}>
            <p>
              Không có sản phẩm {n.ten} nào {lc.t.q ? <>khớp “{lc.t.q}”</> : "với bộ lọc này"}.
            </p>
            <a href={`${goc}#san-pham`}>Xem tất cả {dinhDangSo(lc.tong)} sản phẩm</a>
          </div>
        )}
        {soTrang > 1 ? (
          <nav className={s.phanTrang} aria-label="Phân trang">
            {trang > 1 ? (
              <a href={lienKet(trang - 1)} rel="prev">
                ← Trang trước
              </a>
            ) : null}
            <ol>
              {Array.from({ length: soTrang }, (_, i) => i + 1).map((k) => (
                <li key={k}>
                  {k === trang ? (
                    <span aria-current="page">{k}</span>
                  ) : (
                    <a href={lienKet(k)} aria-label={`Trang ${k}`}>
                      {k}
                    </a>
                  )}
                </li>
              ))}
            </ol>
            {trang < soTrang ? (
              <a href={lienKet(trang + 1)} rel="next">
                Trang sau →
              </a>
            ) : null}
          </nav>
        ) : null}
      </section>

      {giaiPhap.length ? (
        <section className={h.khoiHang} aria-labelledby="giai-phap-hang">
          <div className={s.dauKhoi}>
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
