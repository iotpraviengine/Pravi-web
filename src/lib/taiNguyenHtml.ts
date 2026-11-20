/**
 * Trích tài nguyên /wp-content/uploads/ mà một đoạn HTML tham chiếu — MỘT quy tắc cho trình tải (scripts/tai-uploads-
 * tham-chieu.ts), bước gỡ tham chiếu hỏng của bộ nhập (scripts/nhap-wordpress/tepHong.ts) và trình quét URL (Codex P5-17).
 * Thuộc tính: src, href, srcset (từng ứng viên), poster, data-src, data-srcset. URL tuyệt đối của skv.lighting cũng tính.
 * Kết quả: đường dẫn đã giải mã, bỏ query/fragment, không trùng.
 */
const THUOC_TINH = /\s(?:src|href|poster|data-src)\s*=\s*"([^"]*)"/gi;
const THUOC_TINH_SET = /\s(?:srcset|data-srcset)\s*=\s*"([^"]*)"/gi;
const MIEN_CU = /^https?:\/\/(?:www\.)?skv\.lighting(?=\/)/i;

/** Chuẩn hóa một URL thành đường dẫn /wp-content/uploads/… (đã giải mã, không query/fragment) hoặc null. */
export function duongTaiNguyen(url: string): string | null {
  let u = url.trim().replace(/&amp;/g, "&").replace(MIEN_CU, "");
  if (!u.startsWith("/wp-content/uploads/")) return null;
  u = u.split(/[?#]/)[0];
  try {
    u = decodeURIComponent(u);
  } catch {
    /* giữ nguyên khi mã hóa hỏng */
  }
  return u.includes("..") ? null : u;
}

export function trichTaiNguyen(html: string): string[] {
  const ds = new Set<string>();
  for (const m of html.matchAll(THUOC_TINH)) {
    const d = duongTaiNguyen(m[1]);
    if (d) ds.add(d);
  }
  for (const m of html.matchAll(THUOC_TINH_SET))
    for (const ung of m[1].split(",")) {
      const d = duongTaiNguyen(ung.trim().split(/\s+/)[0] ?? "");
      if (d) ds.add(d);
    }
  return [...ds];
}
