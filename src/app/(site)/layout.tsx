import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import Link from "next/link";
import type React from "react";

import { HOTLINE, HOTLINE_TEL, ZALO } from "@/lib/lienHe";
import { siteUrl } from "@/lib/site";
import "../globals.css";

// Font có đủ dấu tiếng Việt, tải về và phục vụ từ chính site (hiến pháp III).
const face = Familjen_Grotesk({ variable: "--font-face", subsets: ["latin", "vietnamese"], display: "swap" });

// Chỉ tên miền chính sau ngày chuyển mới cho index; máy tính và môi trường thử luôn noindex (contracts/duong-dan.md).
const choIndex = process.env.SITE_ENV === "chinh";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "SKV Lighting", template: "%s – SKV Lighting" },
  robots: choIndex ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#000000" };


/**
 * Khung dùng chung cho web công khai (T024). Đầu trang và chân trang ở dạng tối giản, chạy được khi chặn JavaScript;
 * giao diện đầy đủ theo bản "từng cảnh" thay ở T054 (trang chủ) và các mẫu trang Phase 3–5. Thông tin liên hệ chuyển
 * sang global LienHe ở T048.
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={face.variable}>
      <body>
        <a href="#noi-dung" className="sr-only">
          Bỏ qua tới nội dung chính
        </a>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, padding: "12px 16px", borderBottom: "1px solid var(--line, #333)" }}>
          <Link href="/" style={{ fontWeight: 700, fontSize: 18 }}>
            SKV Lighting
          </Link>
          <a href={HOTLINE_TEL} style={{ minHeight: 44, display: "inline-flex", alignItems: "center" }}>
            Gọi {HOTLINE}
          </a>
        </header>
        <div id="noi-dung">{children}</div>
        <footer style={{ padding: "24px 16px", borderTop: "1px solid var(--line, #333)", fontSize: 14 }}>
          <p>
            Công ty SKV Lighting · Hotline <a href={HOTLINE_TEL}>{HOTLINE}</a> · Zalo <a href={ZALO}>{HOTLINE}</a>
          </p>
        </footer>
      </body>
    </html>
  );
}
