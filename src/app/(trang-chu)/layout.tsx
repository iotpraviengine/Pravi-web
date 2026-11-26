import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import type React from "react";

import { Gtm } from "@/components/Gtm";

import { siteUrl } from "@/lib/site";
import "./trang-chu.css";

/**
 * Root layout riêng của trang chủ (T054): chỉ nạp CSS bản duyệt "từng cảnh" (trang.css + canh.css), không nạp
 * globals.css của các trang khác — tránh trùng lớp (.btn, .wrap, .tile…). Đầu trang, chân trang, nút gọi/Zalo nằm trong
 * trang (đúng bản duyệt). Font Familjen Grotesk tự phục vụ qua next/font (hiến pháp III).
 */
const face = Familjen_Grotesk({ variable: "--font-face", subsets: ["latin", "vietnamese"], display: "swap" });
const choIndex = process.env.SITE_ENV === "chinh";
const GIAM_SAT = "(function(){var d=document.documentElement;d.classList.add('js');function tinh(){if(window.__skvDaChay||window.__skvTinh)return;window.__skvTinh=1;d.classList.remove('js','co-3d');}addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='SCRIPT'&&(t.src||'').indexOf('/_next/')>=0)tinh();},true);addEventListener('load',function(){setTimeout(tinh,8000);});setTimeout(tinh,15000);})()";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "SKV Lighting · Màn hình LED, đèn sân khấu, thiết bị hiệu ứng",
  description: "SKV Lighting cung cấp và thi công màn hình LED, đèn sân khấu, bộ xử lý hình ảnh, thiết bị hiệu ứng cho hội trường, sân khấu và sự kiện trên toàn quốc.",
  alternates: { canonical: siteUrl },
  robots: choIndex ? { index: true, follow: true } : { index: false, follow: false },
  icons: { icon: "/icon.png" }, // logo elip mới (26/11) — src/app/icon.png, favicon.ico
  other: { "skv:id": "tuyen-co-dinh:trang-chu" }, // định danh cho trình quét URL (kế nhiệm trang:99, quyet-dinh.json)
};

export const viewport: Viewport = { themeColor: "#0a0c0f", viewportFit: "cover" };

export default function LayoutTrangChu({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={face.variable} style={{ ["--font" as string]: "var(--font-face), system-ui, sans-serif" }} suppressHydrationWarning>
      <head>
        {/* Bật hiệu ứng TRƯỚC khi vẽ (như bản duyệt — không nhảy bố cục; đo CLS 4G: bật sau khi tải chunk cho 0,26 / 0,48)
            kèm giám sát (Codex P4-10): chunk /_next/ lỗi tải, hoặc 8 giây sau `load` mà hiệu ứng chưa khởi động xong
            , hoặc HẠN TUYỆT ĐỐI 15 giây kể từ khi script này chạy (chunk treo: không có `error` lẫn `load`)
            → bỏ lớp `js`, trang về bản tĩnh đầy đủ và GIỮ bản tĩnh (không bật lại muộn). Tắt JS: không chạy → bản tĩnh. */}
        <script dangerouslySetInnerHTML={{ __html: GIAM_SAT }} />
      </head>
      <body className="canh">
        {choIndex ? <Gtm /> : null}
        {children}
      </body>
    </html>
  );
}
