import type { Metadata } from "next";
import Link from "next/link";

import { docLienHe } from "@/lib/lienHe";

export const metadata: Metadata = { title: "Đã nhận yêu cầu", robots: { index: false, follow: true } };

/** Trang cảm ơn sau khi gửi form không JavaScript (303 từ /api/bao-gia) — T058. */
export default async function DaNhan() {
  const lh = await docLienHe();
  return (
    <main className="container section-sm">
      <h1 className="headline">Đã nhận. Kỹ thuật SKV sẽ gọi lại cho bạn.</h1>
      <p className="lead" style={{ marginTop: 12, maxWidth: 680 }}>
        Cần gấp? Gọi ngay <a href={lh.tel}>{lh.hotline}</a> hoặc <a href={lh.zaloUrl}>nhắn Zalo</a>.
      </p>
      <p style={{ marginTop: 24 }}>
        <Link href="/">Về trang chủ</Link>
      </p>
    </main>
  );
}
