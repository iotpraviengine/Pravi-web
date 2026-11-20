import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import type React from "react";

import { siteUrl } from "@/lib/site";
import "./trang-chu.css";

/**
 * Root layout riêng của trang chủ (T054): chỉ nạp CSS bản duyệt "từng cảnh" (trang.css + canh.css), không nạp
 * globals.css của các trang khác — tránh trùng lớp (.btn, .wrap, .tile…). Đầu trang, chân trang, nút gọi/Zalo nằm trong
 * trang (đúng bản duyệt). Font Familjen Grotesk tự phục vụ qua next/font (hiến pháp III).
 */
const face = Familjen_Grotesk({ variable: "--font-face", subsets: ["latin", "vietnamese"], display: "swap" });
const choIndex = process.env.SITE_ENV === "chinh";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "SKV Lighting · Màn hình LED, đèn sân khấu, thiết bị hiệu ứng",
  description: "SKV Lighting cung cấp và thi công màn hình LED, đèn sân khấu, bộ xử lý hình ảnh, thiết bị hiệu ứng cho hội trường, sân khấu và sự kiện trên toàn quốc.",
  alternates: { canonical: siteUrl },
  robots: choIndex ? { index: true, follow: true } : { index: false, follow: false },
  icons: { icon: "/trang-chu/skv-logo.png" },
};

export const viewport: Viewport = { themeColor: "#0a0c0f", viewportFit: "cover" };

export default function LayoutTrangChu({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={face.variable} style={{ ["--font" as string]: "var(--font-face), system-ui, sans-serif" }} suppressHydrationWarning>
      <head>
        {/* Bật hiệu ứng trước khi vẽ (như bản duyệt); không JS thì giữ bản tĩnh. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="canh">{children}</body>
    </html>
  );
}
