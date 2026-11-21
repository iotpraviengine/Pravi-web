import Link from "next/link";
import type { Metadata } from "next";

import { HOTLINE, HOTLINE_TEL } from "@/lib/lienHe";

export const metadata: Metadata = { title: "Không tìm thấy trang", robots: { index: false, follow: true } };

const NHOM: [string, string][] = [
  ["Màn hình LED", "/man-hinh-led/"],
  ["Bộ xử lý hình ảnh", "/bo-xu-ly-hinh-anh-va-dieu-khien/"],
  ["Linh kiện màn LED", "/phu-kien-man-led/"],
  ["Đèn sân khấu", "/den-san-khau/"],
  ["Thiết bị hiệu ứng", "/thiet-bi-hieu-ung-san-khau/"],
];

/**
 * Trang "không tìm thấy" dựng trong khung site (T084). Mã 404/410 thật do proxy trả bằng trang viết sẵn cùng nội dung
 * (src/proxy.ts — HTML_LOI); trang này dùng khi một mẫu trang tự báo không có dữ liệu.
 */
export default function KhongTimThay() {
  return (
    <main className="container" style={{ padding: "4rem 0", maxWidth: 720 }}>
      <h1>Không tìm thấy trang này</h1>
      <p>Trang có thể đã đổi địa chỉ hoặc không còn. Bạn tìm lại sản phẩm, bài viết ở ô dưới đây.</p>
      <form action="/tim-kiem/" method="get" role="search" style={{ display: "flex", gap: ".5rem", flexWrap: "wrap", margin: "1.5rem 0" }}>
        <label htmlFor="q-404" style={{ width: "100%" }}>
          Tìm sản phẩm hoặc bài viết
        </label>
        <input id="q-404" name="q" type="search" placeholder="Ví dụ: NovaStar H5, máy phun khói" style={{ flex: 1, minWidth: "12rem", minHeight: 44 }} />
        <button type="submit" className="btn btn--primary">
          Tìm
        </button>
      </form>
      <h2 style={{ fontSize: "1rem" }}>Nhóm sản phẩm</h2>
      <ul>
        {NHOM.map(([t, h]) => (
          <li key={h}>
            <Link href={h}>{t}</Link>
          </li>
        ))}
        <li>
          <Link href="/san-pham/">Tất cả sản phẩm</Link>
        </li>
      </ul>
      <p>
        Gọi <a href={HOTLINE_TEL}>{HOTLINE}</a> để được tư vấn, hoặc về <Link href="/">trang chủ</Link>.
      </p>
    </main>
  );
}
