import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import Link from "next/link";
import type React from "react";

import { MenuChinh } from "@/components/MenuChinh";
import { ThanhGoiNhanh } from "@/components/ThanhGoiNhanh";
import { docDieuHuong } from "@/lib/dieuHuong";
import { docLienHe } from "@/lib/lienHe";
import { siteUrl } from "@/lib/site";
import "../globals.css";
import s from "./khung.module.css";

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
 * Khung dùng chung cho các trang ngoài trang chủ (T024, T057). Chạy được khi chặn JavaScript.
 * - Đầu trang luôn có link gọi `tel:` và Zalo (≤ 2 lần chạm trên điện thoại, kể cả khi thanh nổi đang ẩn).
 * - Thanh gọi + Zalo cố định đáy màn hình trên điện thoại (vùng chạm ≥ 44 px), ẩn ở đầu trang và cạnh form báo giá.
 * - Liên hệ đọc từ global LienHe (có bộ nhớ đệm, làm mới khi sửa).
 * - Menu chính (FR-017) đọc từ global Điều hướng; chân trang lặp lại các mục cấp 1.
 * Trang chủ dùng root layout riêng (bản duyệt "từng cảnh").
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [lh, menu] = await Promise.all([docLienHe(), docDieuHuong()]);
  return (
    <html lang="vi" className={face.variable}>
      <body>
        <a href="#noi-dung" className="skip-link">
          Bỏ qua tới nội dung chính
        </a>
        <header className={s.dau}>
          <Link href="/" className={s.thuongHieu}>
            <img src="/trang-chu/skv-logo.png" width={256} height={212} alt="" />
            <span className={s.tenThuongHieu}>SKV Lighting</span>
          </Link>
          <MenuChinh muc={menu} />
          <nav className={s.lienHe} aria-label="Liên hệ nhanh">
            <a href={lh.tel} className={s.nutDau}>
              <span className={s.anNho}>Gọi </span>
              {lh.hotline}
            </a>
            <a href={lh.zaloUrl} className={s.nutDau}>
              Zalo
            </a>
            <Link href="/lien-he/" className={`${s.nutDau} ${s.nutChinh}`}>
              Nhận báo giá
            </Link>
          </nav>
        </header>
        <div id="noi-dung">{children}</div>
        <footer className={s.chan}>
        {menu.length ? (
          <nav aria-label="Các trang chính" className={s.menuChan}>
            <ul>
              {menu.map((m) => (m.href ? <li key={m.href}><a href={m.href}>{m.nhan}</a></li> : null))}
            </ul>
          </nav>
        ) : null}
          {lh.congTy ? (
            <p>
              SKV Lighting là thương hiệu của {lh.congTy}
              {lh.mst ? ` · MST ${lh.mst}` : ""}
            </p>
          ) : null}
          {lh.truSo || lh.vanPhong ? (
            <p>
              {lh.truSo ? `Trụ sở: ${lh.truSo}` : ""}
              {lh.truSo && lh.vanPhong ? " · " : ""}
              {lh.vanPhong ? `Văn phòng: ${lh.vanPhong}` : ""}
            </p>
          ) : null}
          <p>
            Hotline <a href={lh.tel}>{lh.hotline}</a> · Zalo <a href={lh.zaloUrl}>{lh.hotline}</a> · <a href={`mailto:${lh.email}`}>{lh.email}</a> ·{" "}
            <Link href="/lien-he/">Liên hệ</Link>
          </p>
        </footer>
        <ThanhGoiNhanh tel={lh.tel} zalo={lh.zaloUrl} hotline={lh.hotline} />
      </body>
    </html>
  );
}
