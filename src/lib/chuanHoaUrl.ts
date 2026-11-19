/**
 * Chuẩn hóa URL (T014) — theo contracts/duong-dan.md.
 * - Khóa tra: giải mã %xx, chữ thường, bỏ "/" đầu và cuối (không gồm query).
 * - URL chuẩn: chữ thường, có "/" cuối (trừ tệp có đuôi), giữ query.
 * - Tham số theo dõi KHÔNG gây chuyển hướng: trang trả 200, canonical bỏ các tham số này.
 */

export const THAM_SO_THEO_DOI = /^(utm_[a-z0-9_]+|fbclid|gclid|gbraid|wbraid|msclkid|zarsi)$/i;

/** Khóa tra từ pathname; trả null nếu %xx hỏng. */
export function khoaTra(pathname: string): string | null {
  let giai: string;
  try {
    giai = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  return giai
    .normalize("NFC")
    .toLowerCase()
    .replace(/\/{2,}/g, "/")
    .replace(/^\/+|\/+$/g, "");
}

/** Đoạn cuối có dấu chấm thì coi là tệp (không thêm "/"). */
export function laTep(khoa: string): boolean {
  const cuoi = khoa.split("/").pop() ?? "";
  return /\.[a-z0-9]{1,5}$/i.test(cuoi);
}

/** Pathname chuẩn từ khóa: "" → "/", "a/b" → "/a/b/", "a/x.pdf" → "/a/x.pdf". */
export function duongDanChuan(khoa: string): string {
  if (khoa === "") return "/";
  return laTep(khoa) ? `/${khoa}` : `/${khoa}/`;
}

/**
 * Pathname nhận vào có đúng dạng chuẩn không (so sau khi giải mã, để `/m%C3%A0n/` và `/màn/` coi như một).
 * Không xét query (tham số theo dõi không gây chuyển hướng).
 */
export function laDangChuan(pathname: string): boolean {
  const k = khoaTra(pathname);
  if (k === null) return false;
  let giai: string;
  try {
    giai = decodeURIComponent(pathname).normalize("NFC");
  } catch {
    return false;
  }
  return giai === duongDanChuan(k);
}

/** Query bỏ tham số theo dõi — dùng cho canonical. */
export function querySach(search: string): string {
  const p = new URLSearchParams(search);
  for (const k of [...p.keys()]) if (THAM_SO_THEO_DOI.test(k)) p.delete(k);
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Chuẩn hóa một URL đích nhập tay (ví dụ trong ChuyenHuong.den) về pathname chuẩn, giữ query. */
export function chuanHoaDich(den: string): string {
  const u = new URL(den, "https://skv.lighting");
  const k = khoaTra(u.pathname) ?? "";
  return duongDanChuan(k) + u.search;
}
