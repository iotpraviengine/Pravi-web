import { anhDapUng } from "@/lib/anhWp";

/**
 * `<img>` cho ảnh WordPress cũ, có `srcset` từ các cỡ WordPress đã sinh sẵn (src/lib/anhWp.ts) và width/height thật (không
 * nhảy bố cục). `sizes` là chiều rộng hiển thị thật của khung — đặt đúng để điện thoại tải cỡ nhỏ (T087).
 */
export async function AnhWp({
  src,
  alt,
  sizes,
  uuTien,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  /** Ảnh LCP: tải ngay, ưu tiên cao. Mặc định tải lười. */
  uuTien?: boolean;
  className?: string;
}) {
  const a = await anhDapUng(src);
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
      decoding="async"
      {...(uuTien ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
    />
  );
}
