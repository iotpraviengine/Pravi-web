import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Không tìm thấy trang", robots: { index: false, follow: true } };

/** Trang proxy viết lại khi URL không có (404) hoặc đã gỡ hẳn (410). T084 làm bản đầy đủ có tìm kiếm, nhóm sản phẩm. */
export default function KhongTimThay() {
  return (
    <main style={{ padding: "4rem 1rem", maxWidth: 720, margin: "0 auto" }}>
      <h1>Không tìm thấy trang này</h1>
      <p>Trang có thể đã được gỡ. Bạn gọi <a href="tel:0968240789">0968 240 789</a> để được tư vấn, hoặc về <Link href="/">trang chủ</Link>.</p>
    </main>
  );
}
