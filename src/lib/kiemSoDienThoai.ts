/**
 * Kiểm dữ liệu form báo giá (T050) — đúng contracts/bao-gia-api.md. Một chỗ cho API (JSON và form không JS) và form.
 */
export const LOAI_CONG_TRINH = [
  "Hội trường",
  "Phòng họp",
  "Sân khấu, sự kiện",
  "Bar, karaoke",
  "Tiệc cưới, nhà hàng",
  "Trường học, cơ quan",
  "Ngoài trời, mặt tiền",
  "Khác",
] as const;
export const KHI_NAO_CAN = ["Càng sớm càng tốt", "Trong tháng này", "1–3 tháng tới", "Đang tham khảo"] as const;
/** T113 (sườn: ô theo ngữ cảnh công trình). */
export const MOI_TRUONG = ["Trong nhà", "Ngoài trời", "Bán ngoài trời"] as const;
/** Giới hạn độ dài các ô chữ tự do (T113). */
export const DO_DAI = { hoTen: 100, moTa: 2000, sanPham: 200, khuVuc: 100, emailKhach: 200, loaiSanPham: 100 } as const;
/**
 * Hộp liên hệ nhanh ở nút nổi (Mạnh chốt 28/11): form "Để lại số" chỉ bắt buộc số điện thoại + loại sản phẩm cần tư vấn.
 * Danh sách theo các nhóm lớn của menu Sản phẩm; trang sản phẩm chọn sẵn nhóm của sản phẩm đang xem.
 */
export const LOAI_SAN_PHAM = ["Màn hình LED", "Bộ xử lý hình ảnh và điều khiển", "Đèn sân khấu", "Thiết bị hiệu ứng sân khấu", "Thiết bị phụ trợ", "Chưa rõ, cần tư vấn"] as const;
export const LOI_LOAI_SAN_PHAM = "Chọn loại sản phẩm bạn cần tư vấn.";
/** Form báo giá kiểu luxwave.vn (21/11): email không bắt buộc. */
export const LOI_EMAIL = "Email chưa đúng dạng, ví dụ ten@congty.vn";
export const LOI_HO_TEN = "Nhập họ tên để kỹ thuật SKV xưng hô khi gọi lại.";

/**
 * Giá trị lưu trong DB của một lựa chọn: không dấu, chỉ [a-z0-9-] (Payload dùng giá trị select làm tên enum GraphQL —
 * chữ có dấu hay "–" làm hỏng cả lược đồ GraphQL). Nhãn tiếng Việt chỉ để hiển thị.
 */
export const giaTriLuaChon = (nhan: string) =>
  nhan
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
/** Nhãn hiển thị từ giá trị đã lưu. */
export const nhanLuaChon = (giaTri: string | null | undefined) => [...LOAI_CONG_TRINH, ...KHI_NAO_CAN, ...MOI_TRUONG].find((n) => giaTriLuaChon(n) === giaTri) ?? giaTri ?? null;

export const LOI_SO_DIEN_THOAI = "Số chưa đúng. Nhập số di động 10 số (ví dụ 0912 345 678) hoặc số bàn có mã vùng.";
export const LOI_DIEN_TICH = "Diện tích chỉ nhập số, ví dụ 7,5";
export const LOI_DANH_SACH = "Chọn một mục trong danh sách.";
export const LOI_SO_LUONG = "Số lượng nhập số nguyên, ví dụ 4";
export const loiQuaDai = (n: number) => `Tối đa ${n} ký tự.`;

/** Bỏ khoảng trắng, dấu chấm, gạch, ngoặc, dấu + rồi phải khớp ^(0\d{9,10}|84\d{9,10})$. Trả số đã chuẩn hóa hoặc null. */
export function chuanHoaSoDienThoai(nhap: unknown): string | null {
  if (typeof nhap !== "string") return null;
  const so = nhap.replace(/[\s.\-()+]/g, "");
  return /^(0\d{9,10}|84\d{9,10})$/.test(so) ? so : null;
}

/** Diện tích (m²): trống → null; số ≥ 0, ≤ 10.000, một dấu thập phân `,` hoặc `.`. Sai → undefined. */
export function docDienTich(nhap: unknown): number | null | undefined {
  if (nhap === undefined || nhap === null) return null;
  const s = String(nhap).trim();
  if (!s) return null;
  if (!/^\d+([.,]\d+)?$/.test(s)) return undefined;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) && n >= 0 && n <= 10000 ? n : undefined;
}

export type DuLieuBaoGia = {
  soDienThoai: string;
  loaiCongTrinh: string | null;
  dienTich: number | null;
  khiNaoCan: string | null;
  trangGui: string | null;
  // T113 — tùy chọn ở máy chủ (form trang chủ đã duyệt chỉ có số điện thoại); trang /bao-gia/ yêu cầu họ tên + mô tả.
  hoTen: string | null;
  moTa: string | null;
  sanPham: string | null;
  soLuong: number | null;
  moiTruong: string | null;
  khuVuc: string | null;
  emailKhach: string | null;
};
export type KetQuaKiem = { ok: true; duLieu: DuLieuBaoGia } | { ok: false; loi: Record<string, string> };

/** Kiểm cả form; `nhap` là object đã đọc từ JSON hoặc form (tên trường theo hợp đồng). */
export function kiemBaoGia(nhap: Record<string, unknown>): KetQuaKiem {
  const loi: Record<string, string> = {};
  const so = chuanHoaSoDienThoai(nhap.soDienThoai);
  if (!so) loi.soDienThoai = LOI_SO_DIEN_THOAI;
  const dt = docDienTich(nhap.dienTich);
  if (dt === undefined) loi.dienTich = LOI_DIEN_TICH;
  const chon = (v: unknown, ds: readonly string[], ten: string) => {
    const s = typeof v === "string" ? v.trim() : "";
    if (!s) return null;
    if (!ds.includes(s)) loi[ten] = LOI_DANH_SACH;
    return s;
  };
  const loai = chon(nhap.loaiCongTrinh, LOAI_CONG_TRINH, "loaiCongTrinh");
  const khi = chon(nhap.khiNaoCan, KHI_NAO_CAN, "khiNaoCan");
  const trang = typeof nhap.trangGui === "string" && nhap.trangGui.startsWith("/") ? nhap.trangGui.slice(0, 500) : null;
  const moiTruong = chon(nhap.moiTruong, MOI_TRUONG, "moiTruong");
  // Ô chữ tự do: bỏ ký tự điều khiển (trừ xuống dòng), cắt khoảng trắng; quá dài → lỗi (không cắt lặng lẽ).
  const chu = (ten: keyof typeof DO_DAI) => {
    const v = nhap[ten];
    if (v === undefined || v === null) return null;
    const s = String(v).replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "").trim();
    if (!s) return null;
    if (s.length > DO_DAI[ten]) loi[ten] = loiQuaDai(DO_DAI[ten]);
    return s;
  };
  const hoTen = chu("hoTen");
  // Fable X-01: form có ô họ tên (Báo giá, Liên hệ — kiểu Luxwave) thì bắt buộc cả ở máy chủ. Form trang chủ (bản duyệt)
  // không có ô này nên không gửi khóa hoTen.
  if ("hoTen" in nhap && !hoTen && !loi.hoTen) loi.hoTen = LOI_HO_TEN;
  const moTa = chu("moTa");
  const sanPhamTho = chu("sanPham");
  // Form nhanh (nút nổi) gửi khóa loaiSanPham: bắt buộc. Lưu chung vào "Model quan tâm" dạng "Loại · sản phẩm đang xem"
  // (không thêm cột DB). Form /bao-gia/ không gửi khóa này nên không đổi.
  const loaiSanPham = chu("loaiSanPham");
  if ("loaiSanPham" in nhap && !loaiSanPham && !loi.loaiSanPham) loi.loaiSanPham = LOI_LOAI_SAN_PHAM;
  const sanPham = loaiSanPham ? (sanPhamTho ? `${loaiSanPham} · ${sanPhamTho}` : loaiSanPham).slice(0, DO_DAI.sanPham) : sanPhamTho;
  const khuVuc = chu("khuVuc");
  const emailKhach = chu("emailKhach");
  if (emailKhach && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailKhach)) loi.emailKhach = LOI_EMAIL;
  let soLuong: number | null = null;
  const slTho = nhap.soLuong === undefined || nhap.soLuong === null ? "" : String(nhap.soLuong).trim();
  if (slTho) {
    if (/^\d{1,6}$/.test(slTho) && Number(slTho) >= 1) soLuong = Number(slTho);
    else loi.soLuong = LOI_SO_LUONG;
  }
  if (Object.keys(loi).length) return { ok: false, loi };
  return { ok: true, duLieu: { soDienThoai: so!, loaiCongTrinh: loai, dienTich: dt ?? null, khiNaoCan: khi, trangGui: trang, hoTen, moTa, sanPham, soLuong, moiTruong, khuVuc, emailKhach } };
}
