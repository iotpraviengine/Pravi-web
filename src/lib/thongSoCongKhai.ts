/**
 * Thông số sản phẩm (T035, T036) — hiến pháp II, data-model.md SanPham.thongSo / SanPham.boLoc.
 * - `thongSoCongKhai`: HÀM DUY NHẤT trả thông số cho mọi đầu ra công khai (trang, bộ lọc, JSON-LD, tìm kiếm):
 *   chỉ hàng `da-doi-chieu`.
 * - `suyBoLoc`: giá trị lọc suy từ hàng đã đối chiếu (không nhập tay, không đoán).
 * - `kiemNguon`: hàng đã đối chiếu phải có nguồn hợp lệ theo loại nguồn.
 */
import { docSo } from "./dinhDangSo";

export type HangThongSo = {
  nhom?: string | null;
  ten: string;
  giaTri: string;
  donVi?: string | null;
  nguonTaiLieu?: string | number | { id: string | number } | null;
  nguonUrl?: string | null;
  trangThai: "da-doi-chieu" | "chua-doi-chieu";
};

export function thongSoCongKhai(thongSo: HangThongSo[] | null | undefined): HangThongSo[] {
  return (thongSo ?? []).filter((h) => h.trangThai === "da-doi-chieu");
}

export type BoLoc = { trongNhaNgoaiTroi: "trong-nha" | "ngoai-troi" | "ca-hai" | null; buocDiemAnh: number | null };

const TEN_BUOC = /(bước điểm ảnh|khoảng cách điểm ảnh|pixel pitch|\bpitch\b)/i;
const TEN_MOI_TRUONG = /(môi trường|trong nhà\s*\/\s*ngoài trời|ứng dụng|indoor|outdoor)/i;

/** Suy giá trị lọc từ thông số ĐÃ ĐỐI CHIẾU. Không có hàng phù hợp → null (sản phẩm không lọt vào bộ lọc theo giá trị đó). */
export function suyBoLoc(thongSo: HangThongSo[] | null | undefined): BoLoc {
  const ds = thongSoCongKhai(thongSo);
  let buoc: number | null = null;
  let moiTruong: BoLoc["trongNhaNgoaiTroi"] = null;
  for (const h of ds) {
    if (buoc === null && TEN_BUOC.test(h.ten)) {
      const m = `${h.giaTri}`.match(/(\d+(?:[.,]\d+)?)/);
      const so = m ? docSo(m[1]) : null;
      if (so !== null && so > 0 && so < 100) buoc = so;
    }
    if (moiTruong === null && TEN_MOI_TRUONG.test(h.ten)) {
      const v = h.giaTri.toLowerCase();
      const trong = /trong nhà|indoor/.test(v), ngoai = /ngoài trời|outdoor/.test(v);
      moiTruong = trong && ngoai ? "ca-hai" : trong ? "trong-nha" : ngoai ? "ngoai-troi" : null;
    }
  }
  return { trongNhaNgoaiTroi: moiTruong, buocDiemAnh: buoc };
}

export type TaiLieuNguon = { hang?: string | number | null; loai?: string | null };

/**
 * Kiểm nguồn một hàng đã đối chiếu theo LOẠI nguồn: tài liệu → đúng hãng của sản phẩm và là datasheet/catalog/hướng dẫn;
 * đường dẫn → tên miền thuộc danh sách tên miền chính thức của hãng. Trả thông báo lỗi hoặc null nếu hợp lệ.
 */
export function kiemNguon(h: HangThongSo, hangSanPham: string | number | null, taiLieu: TaiLieuNguon | null, tenMienHang: string[]): string | null {
  if (h.trangThai !== "da-doi-chieu") return null;
  if (taiLieu) {
    if (String(taiLieu.hang ?? "") !== String(hangSanPham ?? "-")) return `"${h.ten}": tài liệu nguồn không phải của hãng sản phẩm.`;
    if (!["datasheet", "catalog", "huong-dan"].includes(String(taiLieu.loai))) return `"${h.ten}": loại tài liệu nguồn không hợp lệ.`;
    return null;
  }
  if (h.nguonUrl) {
    let host = "";
    try {
      host = new URL(h.nguonUrl).hostname.toLowerCase();
    } catch {
      return `"${h.ten}": đường dẫn nguồn không hợp lệ.`;
    }
    const hopLe = tenMienHang.some((t) => host === t.toLowerCase() || host.endsWith(`.${t.toLowerCase()}`));
    return hopLe ? null : `"${h.ten}": nguồn ${host} không phải tên miền chính thức của hãng.`;
  }
  return `"${h.ten}": thông số đã đối chiếu phải có nguồn tài liệu hãng.`;
}
