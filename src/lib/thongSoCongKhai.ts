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

/** `tepDung`: tài liệu có tệp PDF dùng được (Media còn, là PDF, tài liệu có checksum) — người gọi tính, xem nguonHopLe. */
export type TaiLieuNguon = { hang?: string | number | null; loai?: string | null; tepDung?: boolean; urlHang?: string | null };

/** Đường dẫn https thuộc tên miền chính thức của hãng (kể cả tên miền con) — Codex P3-22. */
export const urlThuocHang = (u: string | null | undefined, tenMienHang: string[]) => {
  try {
    const x = new URL(String(u ?? ""));
    const host = x.hostname.toLowerCase();
    return x.protocol === "https:" && tenMienHang.some((t) => host === t.toLowerCase() || host.endsWith(`.${t.toLowerCase()}`));
  } catch {
    return false;
  }
};

/** Tên miền web SKV hiện tại — thông số chép từ trang sản phẩm ở đây được công khai (lọc `nguonUrl` để rà lại sau). */
export const NGUON_WEB_SKV = "skv.lighting";

const idNguonTaiLieu = (h: HangThongSo) => (typeof h.nguonTaiLieu === "object" && h.nguonTaiLieu ? h.nguonTaiLieu.id : h.nguonTaiLieu);

/**
 * Kiểm nguồn một hàng đã đối chiếu theo LOẠI nguồn (Codex P3-05, P3-16): mỗi hàng chọn ĐÚNG MỘT loại.
 * - Tài liệu: còn tồn tại (truyền null nếu đã xóa/vào thùng rác), đúng hãng, loại datasheet/catalog/hướng dẫn, và truy
 *   nguyên được (có tệp hoặc đường dẫn trên trang hãng).
 * - Đường dẫn: https, tên miền thuộc danh sách tên miền chính thức của hãng.
 * Trả thông báo lỗi hoặc null nếu hợp lệ. Dùng chung khi lưu, khi dựng trang và khi trả API.
 */
export function kiemNguon(h: HangThongSo, hangSanPham: string | number | null, taiLieu: TaiLieuNguon | null, tenMienHang: string[]): string | null {
  if (h.trangThai !== "da-doi-chieu") return null;
  const idTl = idNguonTaiLieu(h);
  if (idTl && h.nguonUrl) return `"${h.ten}": chỉ chọn một loại nguồn (tài liệu hãng hoặc đường dẫn), không cả hai.`;
  if (idTl) {
    if (!taiLieu) return `"${h.ten}": tài liệu nguồn không còn (đã xóa hoặc trong thùng rác).`;
    if (String(taiLieu.hang ?? "") !== String(hangSanPham ?? "-")) return `"${h.ten}": tài liệu nguồn không phải của hãng sản phẩm.`;
    if (!["datasheet", "catalog", "huong-dan"].includes(String(taiLieu.loai))) return `"${h.ten}": loại tài liệu nguồn không hợp lệ.`;
    if (!taiLieu.tepDung && !urlThuocHang(taiLieu.urlHang, tenMienHang))
      return `"${h.ten}": tài liệu nguồn chưa có tệp PDF đã đối soát hay đường dẫn https trên tên miền chính thức của hãng — không truy nguyên được.`;
    return null;
  }
  if (h.nguonUrl) {
    let u: URL;
    try {
      u = new URL(h.nguonUrl);
    } catch {
      return `"${h.ten}": đường dẫn nguồn không hợp lệ.`;
    }
    if (u.protocol !== "https:") return `"${h.ten}": đường dẫn nguồn phải là https.`;
    const host = u.hostname.toLowerCase();
    // 30/11 (Mạnh): "thông số thì cứ lấy thông số của skv sang là được rồi" — trang sản phẩm trên web SKV cũng là nguồn hợp lệ.
    if (host === NGUON_WEB_SKV) return null;
    const hopLe = tenMienHang.some((t) => host === t.toLowerCase() || host.endsWith(`.${t.toLowerCase()}`));
    return hopLe ? null : `"${h.ten}": nguồn ${host} không phải tên miền chính thức của hãng.`;
  }
  return `"${h.ten}": thông số đã đối chiếu phải có nguồn tài liệu hãng.`;
}
