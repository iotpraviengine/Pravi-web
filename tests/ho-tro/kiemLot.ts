/**
 * Bộ kiểm "thông số chưa đối chiếu không lọt" (T046) — hàm thuần, dùng cho test đầu-cuối và có unit test chứng minh nó
 * BẮT được từng kiểu lọt (Codex P3-11).
 *
 * Ngoại lệ được giới hạn theo trường:
 * - Tên sản phẩm, tên hãng, tên nhóm, hotline: dữ liệu nhận diện, được xuất hiện ở mọi nơi. Tên sản phẩm WordPress có
 *   cụm "số + đơn vị" (vd "Máy Phun Tuyết 2000W …") được GIỮ theo quyết định người dùng (xác nhận 20/11, Codex P3-17) và liệt kê ở
 *   du-lieu/bao-cao/ten-co-thong-so.csv để nhân viên sửa dần; giá trị chưa đối chiếu chỉ được miễn khi nằm NGUYÊN trong tên.
 * - Bảng thông số trên trang và `additionalProperty` của JSON-LD: so KHỚP ĐÚNG tập hàng đã đối chiếu (không thừa, không
 *   thiếu) — không dùng so chuỗi con.
 * - Khu "Tài liệu tải về": mỗi liên kết phải đúng tên một tài liệu catalog của chính sản phẩm (tên do hãng đặt).
 * - Dòng nguồn ("Theo tài liệu hãng: …"): chỉ được gồm tên + phiên bản các tài liệu nguồn và tên miền nguồn của hàng đã
 *   đối chiếu; bỏ các chuỗi đó đi thì không còn chữ số.
 * - Giá trị chưa đối chiếu mà mọi cụm có chữ số đều là MÃ MODEL (có cả chữ lẫn số, vd "DJ-200", "BYH015V1") nằm trong tên
 *   sản phẩm là dữ liệu nhận diện (vd "DJ-200 Mini Haze Machine" của "DJPOWER DJ-200"). Số trần hay số + đơn vị (vd "60",
 *   "60 W" với tên "Mẫu 60") KHÔNG được miễn (Codex P3-11 lượt 2).
 * Mọi phần còn lại (title, meta description, JSON-LD khác, chữ trong main, alt/title/aria-label của ảnh và phần tử) không
 * được chứa bất kỳ giá trị chưa đối chiếu nào.
 */
import { parse, type HTMLElement } from "node-html-parser";

import { coCum, giaTriDangKiem, sachChu } from "../../src/lib/phatHienSoLieu";

/** Cụm "số + đơn vị" viết liền (60w, 15w, 220v, 5l…) — không phải mã model. */
const SO_DON_VI_CUM = /^\d+(?:[.,]\d+)?(?:w|kw|v|hz|khz|mm|cm|m|kg|l|k|bit|px|fps|nits?|lumen)$/i;

export type HangKiem = { ten: string; giaTri: string; donVi?: string | null; trangThai: string };
export type SpKiem = {
  ten: string;
  slug: string;
  canDuyetVan?: boolean | null;
  thongSo: HangKiem[];
  tenHang?: string;
  tenNhom: string[];
  tenCatalog: string[];
  /** Tên, phiên bản tài liệu nguồn và tên miền nguồn của các hàng đã đối chiếu. */
  tenNguon?: string[];
};

export const HOTLINE = "0968 240 789";
export const chuan = (s: string) => sachChu(String(s ?? "")).normalize("NFC").toLowerCase();

/** Giá trị cấm của một sản phẩm: mọi giá trị chưa đối chiếu (bảng + số liệu trong văn/SEO), trừ dữ liệu nhận diện. */
export function giaTriCam(sp: SpKiem, tuBaoCao: string[] = []): string[] {
  const nhanDien = chuan([sp.ten, sp.tenHang ?? "", ...sp.tenNhom, HOTLINE].join(" | "));
  const ung = [...sp.thongSo.filter((h) => h.trangThai !== "da-doi-chieu").map((h) => h.giaTri), ...tuBaoCao];
  const laMaModel = (x: string) => /\d/.test(x) && /\p{L}/u.test(x) && !SO_DON_VI_CUM.test(x);
  const maTrongTen = new Set(chuan(sp.ten).split(/\s+/).filter(laMaModel));
  const chiLaTen = (g: string) => {
    const cum = g.split(/\s+/).filter((x) => /\d/.test(x));
    return cum.length > 0 && cum.every((x) => maTrongTen.has(x));
  };
  return [...new Set(ung.map(chuan))].filter((g) => giaTriDangKiem(g) && !nhanDien.includes(g) && !chiLaTen(g));
}

const KHOA_DUONG_DAN = ["image", "url", "@id", "item", "sameAs", "logo"];
const boDuongDan = (o: unknown): unknown =>
  Array.isArray(o) ? o.map(boDuongDan) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).filter(([k]) => !KHOA_DUONG_DAN.includes(k)).map(([k, v]) => [k, boDuongDan(v)])) : o;
const chuoiLa = (o: unknown): string[] =>
  typeof o === "string" || typeof o === "number" ? [String(o)] : Array.isArray(o) ? o.flatMap(chuoiLa) : o && typeof o === "object" ? Object.values(o).flatMap(chuoiLa) : [];

export type PhanTrang = {
  tieuDe: string;
  moTa: string;
  jsonLdChu: string;
  jsonLdThuocTinh: { ten: string; giaTri: string }[];
  thongSoChinh?: { ten: string; giaTri: string }[];
  chuChinh: string;
  nguon: string;
  thuocTinh: string;
  bangThongSo: { ten: string; giaTri: string }[];
  taiVe: string[];
  coVan: boolean;
};

export function tachTrang(html: string): PhanTrang {
  const goc = parse(html);
  const tieuDe = goc.querySelector("head title")?.textContent ?? "";
  const moTa = goc.querySelector('meta[name="description"]')?.getAttribute("content") ?? "";
  const jsonLd = goc.querySelectorAll('script[type="application/ld+json"]').map((s) => JSON.parse(s.textContent) as unknown);
  const thuocTinhLd: { ten: string; giaTri: string }[] = [];
  const boThuocTinh = (o: unknown): unknown => {
    if (Array.isArray(o)) return o.map(boThuocTinh);
    if (!o || typeof o !== "object") return o;
    const ob = { ...(o as Record<string, unknown>) };
    if (Array.isArray(ob.additionalProperty)) {
      for (const p of ob.additionalProperty as { name: string; value: string }[]) thuocTinhLd.push({ ten: p.name, giaTri: p.value });
      delete ob.additionalProperty;
    }
    return Object.fromEntries(Object.entries(ob).map(([k, v]) => [k, boThuocTinh(v)]));
  };
  const jsonLdChu = jsonLd.flatMap((j) => chuoiLa(boDuongDan(boThuocTinh(j)))).join(" | ");

  const main = goc.querySelector("main") ?? goc;
  const bangThongSo = main.querySelectorAll('[aria-labelledby="thong-so"] tr').map((tr) => ({
    ten: tr.querySelector("th")?.textContent ?? "",
    giaTri: tr.querySelector("td")?.textContent ?? "",
  }));
  const taiVe = main.querySelectorAll('[aria-labelledby="tai-ve"] a').map((a) => a.textContent.replace(/\s*\(PDF\)\s*$/, ""));
  const coVan = main.querySelectorAll("[data-van]").length > 0;
  // Thuộc tính đọc được trên MỌI phần tử của main (kể cả khu liên quan — alt ở đó cũng phải sạch).
  const thuocTinh = main
    .querySelectorAll("[alt],[title],[aria-label]")
    .flatMap((e: HTMLElement) => ["alt", "title", "aria-label"].map((a) => e.getAttribute(a) ?? ""))
    .join(" | ");
  // Chữ chính: bỏ bảng thông số (kiểm cấu trúc riêng), khu tải về (kiểm riêng), khu liên quan/thay thế (tên sản phẩm
  // khác), breadcrumb.
  // Khối "Bài viết liên quan" (21/11): tiêu đề, tóm tắt bài — văn bài viết, không phải thông số sản phẩm.
  for (const el of main.querySelectorAll('[aria-labelledby="lien-quan"], [aria-labelledby="bai-lien-quan"], [aria-labelledby="thay-the"], [aria-labelledby="tai-ve"], nav, script')) el.remove();
  for (const el of main.querySelectorAll('[aria-labelledby="thong-so"] table')) el.remove();
  // Ô "thông số chính" ở đầu trang (bố cục Luxwave, 21/11): kiểm cấu trúc riêng — mọi hàng phải là hàng đã đối chiếu.
  const thongSoChinh = main.querySelectorAll("[data-thong-so-chinh] li").map((li) => ({
    ten: li.querySelector('[data-k="ten"]')?.textContent ?? "",
    giaTri: li.querySelector('[data-k="gia-tri"]')?.textContent ?? "",
  }));
  for (const el of main.querySelectorAll("[data-thong-so-chinh]")) el.remove();
  const nguon = main.querySelectorAll("[data-nguon]").map((e) => e.textContent).join(" ");
  for (const el of main.querySelectorAll("[data-nguon]")) el.remove();
  return { tieuDe, moTa, jsonLdChu, jsonLdThuocTinh: thuocTinhLd, chuChinh: main.textContent, nguon, thuocTinh, bangThongSo, thongSoChinh, taiVe, coVan };
}

const khoaHang = (ten: string, giaTri: string) => `${chuan(ten)} = ${chuan(giaTri)}`;

/** Lỗi của một trang. `hienThi` định dạng giá trị như trang (giaTriHienThi). */
export function kiemTrang(sp: SpKiem, cam: string[], t: PhanTrang, hienThi: (h: HangKiem) => string): string[] {
  const loi: string[] = [];
  const noi: [string, string][] = [
    ["title", t.tieuDe],
    ["mô tả SEO", t.moTa],
    ["JSON-LD", t.jsonLdChu],
    ["chữ trang", t.chuChinh],
    ["alt/title/aria-label", t.thuocTinh],
  ];
  for (const g of cam) for (const [ten, van] of noi) if (coCum(chuan(van), g)) loi.push(`${sp.slug} · ${ten}: "${g}"`);

  const daDoiChieu = new Set(sp.thongSo.filter((h) => h.trangThai === "da-doi-chieu").map((h) => khoaHang(h.ten, hienThi(h))));
  const soSanh = (ds: { ten: string; giaTri: string }[], ten: string) => {
    const tren = new Set(ds.map((h) => khoaHang(h.ten, h.giaTri)));
    for (const k of tren) if (!daDoiChieu.has(k)) loi.push(`${sp.slug} · ${ten} có hàng chưa đối chiếu: ${k}`);
    for (const k of daDoiChieu) if (!tren.has(k)) loi.push(`${sp.slug} · ${ten} thiếu hàng đã đối chiếu: ${k}`);
  };
  soSanh(t.bangThongSo, "bảng thông số");
  // Ô thông số chính hiện giá trị cắt trước " (" (Fable U-04) — so với bản rút gọn của hàng đã đối chiếu.
  const rutGon = (v: string) => v.replace(/\s*\(.*$/, "") || v;
  const daDoiChieuGon = new Set(sp.thongSo.filter((h) => h.trangThai === "da-doi-chieu").map((h) => khoaHang(h.ten, rutGon(hienThi(h)))));
  for (const h of t.thongSoChinh ?? []) if (!daDoiChieuGon.has(khoaHang(h.ten, h.giaTri))) loi.push(`${sp.slug} · ô thông số chính có hàng chưa đối chiếu: ${khoaHang(h.ten, h.giaTri)}`);
  if (t.jsonLdThuocTinh.length || daDoiChieu.size) soSanh(t.jsonLdThuocTinh, "JSON-LD additionalProperty");

  const conLai = (sp.tenNguon ?? []).map(chuan).sort((a, b) => b.length - a.length).reduce((s, x) => (x ? s.split(x).join(" ") : s), chuan(t.nguon));
  if (/\d/.test(conLai)) loi.push(`${sp.slug} · dòng nguồn có chữ số ngoài tên/phiên bản tài liệu: "${conLai.trim()}"`);

  const catalog = new Set(sp.tenCatalog.map(chuan));
  for (const ten of t.taiVe) if (!catalog.has(chuan(ten))) loi.push(`${sp.slug} · tải về có liên kết lạ: "${ten}"`);
  if (sp.canDuyetVan && t.coVan) loi.push(`${sp.slug} · hiện văn chưa duyệt`);
  return loi;
}
