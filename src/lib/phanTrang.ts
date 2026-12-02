/**
 * Phân trang danh sách (?trang=N) — một quy tắc cho proxy (quyết mã 404) và mẫu trang (Codex P3-13, P3-14).
 * Proxy là nơi duy nhất quyết mã trạng thái: với cacheComponents, notFound() trong trang vẫn trả 200.
 */
export const MOI_TRANG = 60;
/** /cong-trinh/ (02/12, Mạnh): 12 công trình một trang — điện thoại không phải cuộn qua cả 43 thẻ. Proxy đếm theo CÙNG số này. */
export const MOI_TRANG_CONG_TRINH = 12;

/** Số trang từ tham số: vắng → 1; chỉ chữ số (tối đa 6), ≥ 1 → số đó; còn lại → null (không hợp lệ). */
export function docSoTrang(giaTri: string | string[] | null | undefined): number | null {
  if (giaTri === null || giaTri === undefined) return 1;
  const s = Array.isArray(giaTri) ? giaTri[0] : giaTri;
  if (Array.isArray(giaTri) && giaTri.length > 1) return null;
  if (!/^\d{1,6}$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 ? n : null;
}

export const tongSoTrang = (tong: number, moiTrang = MOI_TRANG) => Math.max(1, Math.ceil(tong / moiTrang));

/** Tuyến cố định là danh sách phân trang (?trang=N): proxy kiểm số trang qua /api/noi-bo/trang như trang trong bảng Đường dẫn. */
export const TUYEN_CO_DINH_PHAN_TRANG: readonly string[] = ["tin-tuc", "cong-trinh"];
