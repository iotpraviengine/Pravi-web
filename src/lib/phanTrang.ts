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

/**
 * Dãy ô số của thanh phân trang (08/12, Mạnh: "không thể để 1 cụm các dãy số dài… để thành 1 hàng thôi"):
 * trang đầu, trang cuối, trang hiện tại ±1; ở hai đầu giữ đủ ba số (1 2 3 … 43, 1 … 41 42 43).
 * Khoảng trống chỉ thiếu đúng một số thì hiện luôn số đó thay vì "…". `null` = dấu "…". Nhiều nhất 7 ô.
 */
export function dayTrang(trang: number, soTrang: number): (number | null)[] {
  if (soTrang <= 1) return soTrang === 1 ? [1] : [];
  const t = Math.min(Math.max(1, trang), soTrang);
  const co = new Set([1, soTrang, t - 1, t, t + 1]);
  if (t <= 2) co.add(3);
  if (t >= soTrang - 1) co.add(soTrang - 2);
  const so = [...co].filter((k) => k >= 1 && k <= soTrang).sort((a, b) => a - b);
  const ra: (number | null)[] = [];
  so.forEach((k, i) => {
    const truoc = so[i - 1];
    if (i > 0 && k - truoc === 2) ra.push(k - 1);
    else if (i > 0 && k - truoc > 2) ra.push(null);
    ra.push(k);
  });
  return ra;
}
