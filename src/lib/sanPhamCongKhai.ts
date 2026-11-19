/**
 * Phần dùng chung của trang sản phẩm công khai (T043, T046): mô tả SEO không lọt số liệu, hiển thị giá trị thông số.
 * Mọi thông số đưa ra ngoài đều đi qua `thongSoCongKhai` (chỉ hàng đã đối chiếu).
 */
import { dinhDangSo, docSo } from "./dinhDangSo";
import { thongSoCongKhai, type HangThongSo } from "./thongSoCongKhai";

export const CHUA_CO_TAI_LIEU = "Chưa có tài liệu hãng";

type CoTen = { ten?: string | null } | number | string | null | undefined;
const tenCua = (x: CoTen) => (x && typeof x === "object" ? (x.ten ?? "") : "");

/** Chuỗi SEO cũ chỉ được dùng công khai khi không còn chữ số nào ngoài tên sản phẩm (Codex P3-01). */
const khongSoNgoaiTen = (s: string, ten: string) => !/\d/.test(ten ? s.split(ten).join(" ") : s);

/** Tiêu đề trang sản phẩm: tiêu đề Rank Math cũ nếu không mang số liệu, không thì tên sản phẩm. */
export function tieuDeSeoSanPham(doc: { ten?: unknown; seo?: { tieuDe?: string | null } | null }): string {
  const ten = String(doc.ten ?? "").trim();
  const cu = doc.seo?.tieuDe?.trim();
  return cu && khongSoNgoaiTen(cu, ten) ? cu : ten;
}

/**
 * Bản SEO công khai (trang, JSON-LD, REST/GraphQL cho khách) — một phép chiếu duy nhất. SEO nhập từ WordPress là văn
 * CHƯA DUYỆT: chỉ dùng khi cờ `canDuyetVan` được đọc và bằng false; không thì tự sinh từ tên, hãng, nhóm (T040, Codex P3-01).
 */
export function seoCongKhaiSanPham(
  doc: Parameters<typeof moTaSeoSanPham>[0] & { seo?: { tieuDe?: string | null; moTa?: string | null } | null; canDuyetVan?: unknown },
) {
  const ten = String(doc.ten ?? "").trim();
  const daDuyet = doc.canDuyetVan === false;
  const seo = daDuyet ? doc.seo : null;
  const coTieuDe = Boolean(seo?.tieuDe && khongSoNgoaiTen(seo.tieuDe, ten));
  return { tieuDe: coTieuDe ? tieuDeSeoSanPham({ ten, seo }) : null, moTa: moTaSeoSanPham({ ...doc, seo }) };
}

/**
 * Mô tả SEO của sản phẩm. Dùng mô tả Rank Math cũ chỉ khi nó không còn chữ số nào ngoài tên sản phẩm (tránh lọt số liệu
 * chưa đối chiếu); nếu không, sinh một câu không có số từ tên, nhóm và hãng.
 */
export function moTaSeoSanPham(doc: { ten?: unknown; seo?: { moTa?: string | null } | null; thuongHieu?: CoTen; nhom?: CoTen[] | null }): string {
  const ten = String(doc.ten ?? "").trim();
  const cu = doc.seo?.moTa?.trim();
  if (cu && khongSoNgoaiTen(cu, ten)) return cu;
  const hang = tenCua(doc.thuongHieu);
  const nhom = tenCua(doc.nhom?.[0]);
  const loai = nhom ? nhom.toLowerCase() : "thiết bị";
  return `${ten}${hang && hang !== "Chưa rõ hãng" ? ` của ${hang}` : ""}: ${loai} do SKV Lighting phân phối, tư vấn và lắp đặt. Liên hệ để nhận thông số và báo giá.`;
}

/** Giá trị một ô thông số: số trần → định dạng Việt Nam; ô trống → "Chưa có tài liệu hãng". */
export function giaTriHienThi(h: Pick<HangThongSo, "giaTri" | "donVi">): string {
  const g = (h.giaTri ?? "").trim();
  if (!g) return CHUA_CO_TAI_LIEU;
  const so = docSo(g);
  const giaTri = so !== null ? dinhDangSo(so) : g;
  return h.donVi ? `${giaTri} ${h.donVi}` : giaTri;
}

/** Nhóm các hàng công khai theo `nhom` (giữ thứ tự xuất hiện). */
export function thongSoTheoNhom(thongSo: HangThongSo[] | null | undefined): { nhom: string | null; hang: HangThongSo[] }[] {
  const kq: { nhom: string | null; hang: HangThongSo[] }[] = [];
  for (const h of thongSoCongKhai(thongSo)) {
    const n = h.nhom?.trim() || null;
    const cuoi = kq[kq.length - 1];
    if (cuoi && cuoi.nhom === n) cuoi.hang.push(h);
    else kq.push({ nhom: n, hang: [h] });
  }
  return kq;
}
