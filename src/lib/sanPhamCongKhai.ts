/**
 * Phần dùng chung của trang sản phẩm công khai (T043, T046): mô tả SEO không lọt số liệu, hiển thị giá trị thông số.
 * Mọi thông số đưa ra ngoài đều đi qua `thongSoCongKhai` (chỉ hàng đã đối chiếu).
 */
import { dinhDangSo, docSo } from "./dinhDangSo";
import { thongSoCongKhai, type HangThongSo } from "./thongSoCongKhai";

export const CHUA_CO_TAI_LIEU = "Chưa có tài liệu hãng";

type CoTen = { ten?: string | null } | number | string | null | undefined;
const tenCua = (x: CoTen) => (x && typeof x === "object" ? (x.ten ?? "") : "");

/**
 * Mô tả SEO của sản phẩm. Dùng mô tả Rank Math cũ chỉ khi nó không còn chữ số nào ngoài tên sản phẩm (tránh lọt số liệu
 * chưa đối chiếu); nếu không, sinh một câu không có số từ tên, nhóm và hãng.
 */
export function moTaSeoSanPham(doc: { ten?: unknown; seo?: { moTa?: string | null } | null; thuongHieu?: CoTen; nhom?: CoTen[] | null }): string {
  const ten = String(doc.ten ?? "").trim();
  const cu = doc.seo?.moTa?.trim();
  if (cu && !/\d/.test(cu.split(ten).join(" "))) return cu;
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
