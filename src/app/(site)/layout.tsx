import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Familjen_Grotesk } from "next/font/google";
import type React from "react";

import { Gtm } from "@/components/Gtm";

import { DauTrang, LopNoi } from "@/components/MenuChinh";
import { ChanTrang } from "@/components/ChanTrang";
import { NutNoi } from "@/components/NutNoi";
import { docDieuHuong } from "@/lib/dieuHuong";
import { docLienHe } from "@/lib/lienHe";
import { ogChung, siteUrl, TEN_HIEN_THI } from "@/lib/site";
import "../globals.css";
// GUDRIX 2 (Mạnh 12/12: giống hệt mẫu http://localhost:8093): CSS chép nguyên từ mau-3-phong-cach, đúng thứ tự nạp của mẫu.
import "./g2/chung.css";
import "./g2/g2.css";
import "./g2/g2-the.css";
import "./g2/g2-menu.css";
import "./g2/g2-nen-song.css";
import "./g2/g2-hieu-ung.css";
import "./g2/g2-khuon.css";
// Lớp chung (lop-chung): nối header của layout vào khối đầu trang `data-khoi-dau`, dự phòng khi trang không có khối đó, lề co-le.
import "./g2/trang-chung.css";
// Bảng sổ xuống của mục Sản phẩm (Mạnh 12/12: như menu cũ).
import "./g2/menu-san-pham.css";
// Khối dưới chuột / focus nổi lên viền cam (Mạnh 12/12: "chuột đi đến đâu thì nổi các khối lên").
import "./g2/hover-hanh-trinh.css";
import "./g2/he-bo-goc.css";
import s from "./khung.module.css";

// Font có đủ dấu tiếng Việt, tải về và phục vụ từ chính site (hiến pháp III).
// T087 (08/12): thêm "latin-ext" chỉ để Next PRELOAD tệp này — trang nào cũng tải nó (ă, đ, ơ, ư… khớp unicode-range latin-ext
// trước) nhưng trước đây tìm thấy muộn, đổi font giữa chừng làm thân bài dịch xuống (CLS 0,109 ở bài tin khi đo local).
const face = Familjen_Grotesk({ variable: "--font-face", subsets: ["latin", "latin-ext", "vietnamese"], display: "swap" });
// Font tiêu đề của mẫu GUDRIX 2 (Mạnh chốt 10/12): Be Vietnam Pro cho h1–h3.
const tieuDe = Be_Vietnam_Pro({ variable: "--font-be-vn", subsets: ["latin", "latin-ext", "vietnamese"], weight: ["500", "600", "700", "800"], display: "swap" });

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
 * - Đầu trang (GUDRIX 2, 12/12): logo · năm mục (Sản phẩm có bảng sổ xuống) · nút tìm; điện thoại có thanh dính + nút Menu. Không có nút Zalo ở đầu trang.
 * - Nút nổi góc phải (Zalo mở hộp nhắn, Gọi) trên mọi kích thước màn hình, vùng chạm ≥ 48 px.
 * - Liên hệ đọc từ global LienHe (có bộ nhớ đệm, làm mới khi sửa).
 * - Chân trang (ChanTrang) đọc global Điều hướng: 4 cột trên khối trắng bo góc.
 * Trang chủ (bản thử 2, 26/11) cũng nằm trong khung này: src/app/(site)/page.tsx.
 */
// Người dùng 21/11: trang con nền sáng ("để nền sáng đi cho dễ chỉnh"); từ 26/11 trang chủ cũng nền sáng.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [lh, dh] = await Promise.all([docLienHe(), docDieuHuong()]);
  // Bảng Sản phẩm ở đầu trang: nhóm sản phẩm + cột logo hãng lấy từ global Điều hướng (như menu cũ).
  const spMuc = dh.muc.find((m) => m.href === "/san-pham/");
  const sp = spMuc ? { sp: spMuc, hang: dh.muc.find((m) => m.href === "/thuong-hieu/" && m.con.length > 0) } : undefined;
  // Người dùng 22/11: chân trang gọn theo bố cục Apple, dùng chung với trang chủ (ChanTrang); Zalo thành nút nổi có hộp nhắn.
  return (
    <html lang="vi" className={`${face.variable} ${tieuDe.variable}`} data-theme="light">
      <body className={s.than}>
        {choIndex ? <Gtm /> : null}
        <a href="#noi-dung" className="skip-link">
          Bỏ qua tới nội dung chính
        </a>
        {/* 12/12 (Mạnh, v2 "giống hệt mẫu 8093"): header đúng markup mẫu (header.dau), không nút Zalo; g2/trang-chung.css đặt nó đè lên
            khối đầu trang `data-khoi-dau` (quy ước .scratch/ap-gudrix-2/v2/QUY-UOC-KHOI-DAU.md). Thanh nổi, ô tìm, lớp phủ menu nằm trong LopNoi. */}
        <DauTrang sp={sp} />
        <div id="noi-dung">{children}</div>
        <ChanTrang lh={lh} dh={dh} />
        <LopNoi zaloUrl={lh.zaloUrl} sp={sp} />
        <NutNoi zalo={lh.zalo} zaloUrl={lh.zaloUrl} hotline={lh.hotline} tel={lh.tel} />
      </body>
    </html>
  );
}
