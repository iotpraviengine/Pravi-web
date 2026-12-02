/**
 * Thuộc tính cookie đăng nhập Payload (02/12, phiếu .scratch/security-skv/issues/03-secure-cookie.md — mặc định Payload secure:false).
 * Quyết định theo CẤU HÌNH MÁY CHỦ, không theo header của yêu cầu (X-Forwarded-Proto… khách tự giả được):
 * - COOKIE_SECURE=1 / 0 ghi đè rõ ràng (ví dụ chạy thử http trong mạng nội bộ);
 * - không đặt thì Secure khi địa chỉ site (NEXT_PUBLIC_SITE_URL, nhúng lúc build) là https — moi/skv.lighting bật,
 *   local http://localhost:… tắt để vẫn đăng nhập được.
 * HttpOnly: Payload luôn đặt. SameSite Lax như mặc định (quản trị mở từ liên kết ngoài vẫn giữ phiên, form khác site không gửi kèm).
 */
// Đọc thẳng `process.env.NEXT_PUBLIC_SITE_URL` (không qua biến trung gian): Next chỉ thay giá trị NEXT_PUBLIC_* lúc build ở chỗ viết
// đúng dạng này. Container chạy không có biến đó lúc chạy (chỉ có ở bước build Dockerfile) — lần deploy 02/12 17:40 đọc qua
// object `process.env` nên ra undefined → cookie trên moi chưa có Secure.
const MAC_DINH = { COOKIE_SECURE: process.env.COOKIE_SECURE, NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL };
export function cookieDangNhap(env: Record<string, string | undefined> = MAC_DINH): { secure: boolean; sameSite: "Lax" } {
  const ep = env.COOKIE_SECURE?.trim();
  const secure = ep === "1" || ep === "true" ? true : ep === "0" || ep === "false" ? false : /^https:\/\//i.test(env.NEXT_PUBLIC_SITE_URL ?? "");
  return { secure, sameSite: "Lax" };
}
