import type { CSSProperties } from "react";

import { anhDapUng } from "@/lib/anhWp";

/** Thẻ nội dung (Tin tức / Dự án / Giải pháp / bài liên quan) — 08/12: khung 16:9 theo ảnh bìa WordPress (800×450, chữ in sát mép). */
export const KHUNG_THE = 16 / 9;
export const NGUONG_THE = 0.8;

/**
 * `<img>` cho ảnh WordPress cũ, có `srcset` từ các cỡ WordPress đã sinh sẵn (src/lib/anhWp.ts) và width/height thật (không
 * nhảy bố cục). `sizes` là chiều rộng hiển thị thật của khung — đặt đúng để điện thoại tải cỡ nhỏ (T087).
 */
export async function AnhWp({
  src,
  alt,
  sizes,
  uuTien,
  som,
  className,
  style,
  khung,
  nguong = 0.7,
}: {
  src: string;
  alt: string;
  sizes: string;
  /** Ảnh LCP: tải ngay, ưu tiên cao. Mặc định tải lười. */
  uuTien?: boolean;
  /** Ảnh ở màn đầu (vài ô đầu lưới, rà 28/11): tải ngay, không chờ JavaScript/cuộn — không đẩy ưu tiên cao như uuTien. */
  som?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Tỷ lệ khung hiển thị (rộng/cao, vd 16 / 10) khi khung cắt ảnh bằng `cover`. Ảnh lệch tỷ lệ tới mức cover chỉ còn thấy
   * dưới 70% (poster dọc, banner rất ngang — họp 03/12: "ảnh Tin tức bị crop sai") thì hiện trọn ảnh (`contain`) trên nền khung. */
  khung?: number;
  /** Ngưỡng phần ảnh thấy được để chuyển sang `contain` (mặc định 0.7). Thẻ nội dung dùng NGUONG_THE: ảnh 4:3 có chữ trong
   * khung 16:9 hiện trọn thay vì mất 1/4 chiều cao cùng chữ. */
  nguong?: number;
}) {
  const a = await anhDapUng(src);
  const r = a.width && a.height ? a.width / a.height : null;
  const lech = khung && r ? Math.min(r, khung) / Math.max(r, khung) < nguong : false;
  const kieu = lech ? { objectFit: "contain" as const, ...style } : style;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- ảnh WordPress phục vụ tĩnh qua Caddy, không qua next/image
    <img
      src={a.src}
      srcSet={a.srcSet}
      sizes={a.srcSet ? sizes : undefined}
      width={a.width}
      height={a.height}
      alt={alt}
      className={className}
      style={kieu}
      data-tron={lech ? "" : undefined}
      decoding="async"
      {...(uuTien ? { fetchPriority: "high" as const } : som ? {} : { loading: "lazy" as const })}
    />
  );
}
