import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import Link from "next/link";
import type React from "react";

import { MenuChinh, OTimKiem } from "@/components/MenuChinh";
import { ThanhGoiNhanh } from "@/components/ThanhGoiNhanh";
import { docDieuHuong, tatCaMuc } from "@/lib/dieuHuong";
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

export const viewport: Viewport = { themeColor: "#0a0c0f" };

/**
 * Khung dùng chung cho các trang ngoài trang chủ (T024, T057). Chạy được khi chặn JavaScript.
 * - Đầu trang luôn có link gọi `tel:` và Zalo (≤ 2 lần chạm trên điện thoại, kể cả khi thanh nổi đang ẩn).
 * - Thanh gọi + Zalo cố định đáy màn hình trên điện thoại (vùng chạm ≥ 44 px), ẩn ở đầu trang và cạnh form báo giá.
 * - Liên hệ đọc từ global LienHe (có bộ nhớ đệm, làm mới khi sửa).
 * - Menu chính (FR-017) đọc từ global Điều hướng; chân trang lặp lại các mục cấp 1.
 * Trang chủ dùng root layout riêng (bản duyệt "từng cảnh").
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [lh, dh] = await Promise.all([docLienHe(), docDieuHuong()]);
  // Chân trang theo sườn: cột Sản phẩm, Giải pháp, Dịch vụ, Tài nguyên, Tin tức, Về SKV (mục có con, kể cả mục chỉ ở chân
  // trang của phương án B) + hàng trang chính (đầu trang + chân trang) + chính sách.
  const tatCa = tatCaMuc(dh);
  const COT = ["/san-pham/", "/giai-phap/", "/dich-vu/", "/tai-nguyen/", "/tin-tuc/", "/ve-skv-lighting/"];
  const cotChan = tatCa.filter((m) => m.href && m.con.length && COT.includes(m.href)).sort((a, b) => COT.indexOf(a.href!) - COT.indexOf(b.href!));
  return (
    <html lang="vi" className={face.variable}>
      <body>
        <a href="#noi-dung" className="skip-link">
          Bỏ qua tới nội dung chính
        </a>
        <header className={s.dau}>
          {/* prefetch tắt: tải trước trang chủ kéo CSS/JS trang chủ vào lúc trang con đang dựng (Fable rà LCP 21/11). */}
          <Link href="/" prefetch={false} className={s.thuongHieu} aria-label="SKV Lighting — Trang chủ">
            <img src="/trang-chu/skv-logo-96.webp" width={96} height={80} alt="" fetchPriority="low" decoding="async" />
            <span className={s.tenThuongHieu}>SKV Lighting</span>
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
          <nav className={s.lienHe} aria-label="Liên hệ nhanh">
            <a href={lh.tel} className={s.nutDau}>
              <span className={s.anNho}>Gọi{" "}</span>
              {lh.hotline}
            </a>
            <a href={lh.zaloUrl} className={`${s.nutDau} ${s.zaloDau}`}>
              Zalo
            </a>
            <Link href="/bao-gia/" className={`${s.nutDau} ${s.nutChinh}`}>
              Nhận báo giá
            </Link>
          </nav>
          <MenuChinh muc={dh.muc} phu={dh.mucChan} />
        </header>
        <div id="noi-dung">{children}</div>
        <footer className={s.chan}>
          {cotChan.length ? (
            <div className={s.cotChan}>
              {cotChan.map((m) => (
                <nav key={m.href} aria-label={m.nhan}>
                  <h2 className={s.tieuDeCot}>
                    <a href={m.href!}>{m.nhan}</a>
                  </h2>
                  <ul>
                    {m.con.slice(0, 8).map((c) => (
                      <li key={c.href}>
                        <a href={c.href}>{c.nhan}</a>
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
              {/* Fable F-03: cột Liên hệ (thay hàng 9 liên kết lặp lại các cột). */}
              <nav aria-label="Liên hệ">
                <h2 className={s.tieuDeCot}>
                  <Link href="/lien-he/">Liên hệ</Link>
                </h2>
                <ul>
                  <li>
                    <a href={lh.tel}>Hotline {lh.hotline}</a>
                  </li>
                  <li>
                    <a href={lh.zaloUrl}>Zalo</a>
                  </li>
                  <li>
                    <a href={`mailto:${lh.email}`}>{lh.email}</a>
                  </li>
                  <li>
                    <Link href="/bao-gia/">Nhận báo giá</Link>
                  </li>
                </ul>
              </nav>
            </div>
          ) : null}
          {dh.chanTrang.length ? (
            <nav aria-label="Chính sách" className={s.chinhSach}>
              <ul>
                {dh.chanTrang.map((c) => (
                  <li key={c.href}>
                    <a href={c.href}>{c.nhan}</a>
                  </li>
                ))}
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
          {/* Sườn: chân trang có mạng xã hội — từ global Liên hệ, chỉ link https (Fable S-12). */}
          {(lh.mangXaHoi ?? []).filter((m) => /^https:\/\//.test(m.url)).length ? (
            <p>
              {(lh.mangXaHoi ?? [])
                .filter((m) => /^https:\/\//.test(m.url))
                .map((m, i) => (
                  <span key={m.url}>
                    {i ? " · " : ""}
                    <a href={m.url} rel="me noopener">
                      {m.ten}
                    </a>
                  </span>
                ))}
            </p>
          ) : null}
        </footer>
        <ThanhGoiNhanh tel={lh.tel} zalo={lh.zaloUrl} hotline={lh.hotline} />
      </body>
    </html>
  );
}
