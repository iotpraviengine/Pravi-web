import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import Link from "next/link";
import type React from "react";

import { Gtm } from "@/components/Gtm";

import { MenuChinh, OTimKiem } from "@/components/MenuChinh";
import { ChanTrang } from "@/components/ChanTrang";
import { NutNoi } from "@/components/NutNoi";
import { docDieuHuong } from "@/lib/dieuHuong";
import { docLienHe } from "@/lib/lienHe";
import { ogChung, siteUrl, TEN_HIEN_THI } from "@/lib/site";
import "../globals.css";
import s from "./khung.module.css";

// Font có đủ dấu tiếng Việt, tải về và phục vụ từ chính site (hiến pháp III).
// T087 (08/12): thêm "latin-ext" chỉ để Next PRELOAD tệp này — trang nào cũng tải nó (ă, đ, ơ, ư… khớp unicode-range latin-ext
// trước) nhưng trước đây tìm thấy muộn, đổi font giữa chừng làm thân bài dịch xuống (CLS 0,109 ở bài tin khi đo local).
const face = Familjen_Grotesk({ variable: "--font-face", subsets: ["latin", "latin-ext", "vietnamese"], display: "swap" });

// Chỉ tên miền chính sau ngày chuyển mới cho index; máy tính và môi trường thử luôn noindex (contracts/duong-dan.md).
const choIndex = process.env.SITE_ENV === "chinh";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: TEN_HIEN_THI, template: `%s – ${TEN_HIEN_THI}` },
  robots: choIndex ? { index: true, follow: true } : { index: false, follow: false },
  // Không đặt og:title chung: trang tĩnh không khai OG thì Facebook/Zalo lấy <title> của trang thay vì một tên chung.
  openGraph: ogChung(),
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

/**
 * Khung dùng chung cho các trang ngoài trang chủ (T024, T057). Chạy được khi chặn JavaScript.
 * - Đầu trang luôn có link gọi `tel:` và Zalo (≤ 2 lần chạm trên điện thoại, kể cả khi thanh nổi đang ẩn).
 * - Nút nổi góc phải (Zalo mở hộp nhắn, Gọi) trên mọi kích thước màn hình, vùng chạm ≥ 48 px.
 * - Liên hệ đọc từ global LienHe (có bộ nhớ đệm, làm mới khi sửa).
 * - Menu chính (FR-017) đọc từ global Điều hướng; chân trang (ChanTrang) xếp các mục cấp 1 thành 5 cột có tiêu đề.
 * Trang chủ (bản thử 2, 26/11) cũng nằm trong khung này: src/app/(site)/page.tsx.
 */
// Người dùng 21/11: trang con nền sáng ("để nền sáng đi cho dễ chỉnh"); từ 26/11 trang chủ cũng nền sáng.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [lh, dh] = await Promise.all([docLienHe(), docDieuHuong()]);
  // Người dùng 22/11: chân trang gọn theo bố cục Apple, dùng chung với trang chủ (ChanTrang); Zalo thành nút nổi có hộp nhắn.
  return (
    <html lang="vi" className={face.variable} data-theme="light">
      <body className={s.than}>
        {choIndex ? <Gtm /> : null}
        <a href="#noi-dung" className="skip-link">
          Bỏ qua tới nội dung chính
        </a>
        <header className={s.dau}>
          {/* prefetch tắt: tải trước trang chủ kéo CSS/JS trang chủ vào lúc trang con đang dựng (Fable rà LCP 21/11). */}
          <Link href="/" prefetch={false} className={s.thuongHieu} aria-label={`${TEN_HIEN_THI} — Trang chủ`}>
            <img src="/images/brand/skv-logo-chinh-thuc.svg" width={1487} height={925} alt="" decoding="async" />
            <span className={s.tenThuongHieu}>{TEN_HIEN_THI}</span>
          </Link>
          {/* Máy tính: đầu trang một hàng như trang chủ — tìm kiếm thu thành nút mở ô (details, chạy khi tắt JS). */}
          <details className={s.timMayTinh} data-menu data-tim>
            <summary className={s.nutTimDau} aria-label="Tìm kiếm">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="8.5" cy="8.5" r="5.5" />
                <path d="m13 13 4 4" />
              </svg>
            </summary>
            <div className={s.bangTim}>
              <OTimKiem id="tim-dau-trang" />
            </div>
          </details>
          {/* Người dùng 21/11: bỏ số điện thoại ở đầu trang (hotline vẫn ở chân trang, thanh gọi nhanh trên điện thoại, trang báo giá). */}
          {/* 28/11 (Mạnh): điện thoại — nút "Zalo" đầu trang mở hộp liên hệ 3 lựa chọn của nút nổi (#hop-zalo, tấm trượt từ dưới);
              máy tính (> 760 px) bỏ nút này vì đã có nút nổi góc phải. */}
          <nav className={s.lienHe} aria-label="Liên hệ nhanh">
            <button type="button" popoverTarget="hop-zalo" className={`${s.nutDau} ${s.zaloDau}`} aria-label="Zalo, gọi điện hoặc để lại số cho SKV">
              Zalo
            </button>
          </nav>
          <MenuChinh muc={dh.muc} phu={dh.mucChan} />
        </header>
        <div id="noi-dung">{children}</div>
        <ChanTrang lh={lh} dh={dh} />
        <NutNoi zalo={lh.zalo} zaloUrl={lh.zaloUrl} hotline={lh.hotline} tel={lh.tel} />
      </body>
    </html>
  );
}
