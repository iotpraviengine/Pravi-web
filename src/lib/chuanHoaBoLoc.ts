/**
 * Chuẩn hóa giá trị lọc từ thông số ĐÃ ĐỐI CHIẾU (23/11, rà dữ liệu nhập từ WordPress) — chỉ đọc, không sửa DB.
 *
 * Dữ liệu thật ghi bước điểm ảnh nhiều kiểu: "2,5" + đơn vị mm, "P1.5625/P1.953/P2.5", "1,25; 1,5; 1,9", "3,9-7,8; 3,91",
 * "2,97 (trong nhà); 3,91 (ngoài trời)", "40 × 40" (ngang × dọc). `SanPham.boLoc.buocDiemAnh` lưu MỘT số (số đầu tiên) nên
 * cabin nhiều bước chỉ lọt vào một khoảng. Ở đây đọc MỌI bước một model có ("P2.5", "P 2.5", "2.5mm", "2,5 mm" cùng ra 2.5).
 * Môi trường: "Trong nhà", "Fully Indoor", "Only Indoor" → trong nhà; "Both indoor and outdoor", "Indoor/Outdoor" → cả hai.
 * Hàng tên "Độ tương phản môi trường", "Nhiệt độ môi trường", "Ứng dụng máy tính bảng" không phải môi trường lắp đặt.
 */
import { thongSoCongKhai, type HangThongSo } from "./thongSoCongKhai";

export type MoiTruongSp = "trong-nha" | "ngoai-troi" | "ca-hai";
export type ThuocTinhLoc = { buoc: number[]; moiTruong: MoiTruongSp | null };

const TEN_BUOC = /(bước điểm ảnh|khoảng cách điểm ảnh|pixel pitch|\bpitch\b)/i;
const TEN_MOI_TRUONG = /(môi trường|trong nhà\s*\/\s*ngoài trời|ứng dụng|indoor|outdoor)/i;
const KHONG_PHAI_MOI_TRUONG = /(tương phản|nhiệt độ|độ ẩm|máy tính|phần mềm)/i;

/** Mọi bước điểm ảnh (mm) trong một chuỗi, đã bỏ trùng, tăng dần. Đơn vị cm đổi ra mm; chuỗi không có số → []. */
export function docBuocDiemAnh(giaTri: string | null | undefined, donVi?: string | null): number[] {
  const s = String(giaTri ?? "");
  const heSo = /^\s*cm\s*$/i.test(donVi ?? "") || /\d\s*cm\b/i.test(s) ? 10 : 1;
  const out = new Set<number>();
  for (const m of s.matchAll(/(\d+(?:[.,]\d+)?)/g)) {
    const so = Number(m[1].replace(",", ".")) * heSo;
    if (Number.isFinite(so) && so >= 0.3 && so < 100) out.add(Math.round(so * 10000) / 10000);
  }
  return [...out].sort((a, b) => a - b);
}

/** Môi trường lắp đặt từ một giá trị chữ (tiếng Việt hoặc tiếng Anh của tài liệu hãng). */
export function docMoiTruong(giaTri: string | null | undefined): MoiTruongSp | null {
  const v = String(giaTri ?? "").toLowerCase();
  const trong = /trong nhà|indoor/.test(v);
  const ngoai = /ngoài trời|outdoor/.test(v);
  return trong && ngoai ? "ca-hai" : trong ? "trong-nha" : ngoai ? "ngoai-troi" : null;
}

/** Giá trị lọc của một sản phẩm, chỉ từ hàng thông số đã đối chiếu tài liệu hãng (hiến pháp II). */
export function suyThuocTinh(thongSo: HangThongSo[] | null | undefined): ThuocTinhLoc {
  const buoc = new Set<number>();
  let moiTruong: MoiTruongSp | null = null;
  for (const h of thongSoCongKhai(thongSo)) {
    if (TEN_BUOC.test(h.ten)) for (const b of docBuocDiemAnh(h.giaTri, h.donVi)) buoc.add(b);
    if (TEN_MOI_TRUONG.test(h.ten) && !KHONG_PHAI_MOI_TRUONG.test(h.ten)) {
      const m = docMoiTruong(h.giaTri);
      if (m) moiTruong = moiTruong && moiTruong !== m ? "ca-hai" : m;
    }
  }
  return { buoc: [...buoc].sort((a, b) => a - b), moiTruong };
}

/** Khóa so tên hãng: "NovaStar", "Novastar", "NOVASTAR", "Nova Star" cùng một khóa. */
export const khoaHang = (ten: string) =>
  ten
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
