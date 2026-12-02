/**
 * Header chống nhúng trang (02/12, phiếu .scratch/security-skv/issues/02-frame-policy.md — moi thiếu CSP/X-Frame-Options).
 * - Mọi trang: chỉ chính site được nhúng (frame-ancestors 'self' + X-Frame-Options SAMEORIGIN — trình duyệt cũ chỉ hiểu XFO).
 * - Trang quản trị /admin: không cho nhúng ở đâu (DENY). Xem trước trong CMS mở tab mới (admin.preview), không có live preview
 *   dạng iframe, nên 'none' không chặn chức năng nào.
 * Chỉ quy định AI ĐƯỢC NHÚNG trang SKV (frame-ancestors), không phải SKV được nhúng gì (frame-src) — iframe YouTube, bản đồ trong
 * trang vẫn chạy. Chưa thêm script-src: trang đang dùng script inline; mở rộng CSP thì bắt đầu bằng Report-Only.
 * Thứ tự: quy tắc sau ghi đè quy tắc trước cùng khóa (Next headers) → /admin đặt sau.
 */
export type NhomHeader = { source: string; headers: { key: string; value: string }[] };

export function headerChongNhung(): NhomHeader[] {
  return [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
      ],
    },
    {
      source: "/admin/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "X-Frame-Options", value: "DENY" },
      ],
    },
    {
      source: "/admin",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "X-Frame-Options", value: "DENY" },
      ],
    },
  ];
}
