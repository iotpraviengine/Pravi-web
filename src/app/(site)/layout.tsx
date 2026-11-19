import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import type React from "react";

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

/** Khung dùng chung cho web công khai (T008). Đầu trang, chân trang, token màu đầy đủ làm ở T024. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={face.variable}>
      <body>{children}</body>
    </html>
  );
}
