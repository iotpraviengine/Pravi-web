import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

import { headerChongNhung } from "./src/lib/headerBaoMat";

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  // Ảnh Docker (T088): bản standalone chỉ khi build trong Dockerfile; trên máy tính giữ `next start` như cũ.
  ...(process.env.BUILD_STANDALONE ? { output: "standalone" as const } : {}),
  // Đường dẫn giữ dấu "/" cuối như WordPress; proxy.ts là nơi duy nhất chuyển hướng (contracts/duong-dan.md,
  // docs/ghi-chu-next16.md): tắt tự chuyển slash của Next và cho proxy thấy URL gốc.
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  skipProxyUrlNormalize: true,
};

const daBoc = withPayload(nextConfig);
const headersGoc = daBoc.headers;
const rewritesGoc = daBoc.rewrites;

// 12/12: ảnh WordPress cũ (/wp-content/uploads/…) và /media/… do Caddy phục vụ (docker/dev/Caddyfile, cổng 8080 — giống production).
// Mở thẳng Next ở cổng 3000 khi dev thì các ảnh này 404. CHỈ khi dev: chuyển hai đường này sang Caddy :8080 (Caddy trả tệp tĩnh,
// không vòng lại 3000). Production/build không có rewrite này. Đổi đích bằng DEV_ANH_GOC nếu Caddy chạy cổng khác.
const ANH_DEV = process.env.NODE_ENV === "development" ? (process.env.DEV_ANH_GOC ?? "http://localhost:8080") : null;
type Rw = { source: string; destination: string };
type NhomRw = { beforeFiles?: Rw[]; afterFiles?: Rw[]; fallback?: Rw[] };

export default {
  ...daBoc,
  // Fable rà LCP (21/11, docs/ra-soat-fable-lcp-21-11.md): withPayload gắn `Critical-CH: Sec-CH-Prefers-Color-Scheme` cho mọi
  // đường dẫn → Chrome bỏ lượt tải đầu và tải lại trang (+0,5–0,8 s LCP). Lọc riêng header này; giữ Accept-CH và Vary.
  // 02/12: thêm header chống nhúng (src/lib/headerBaoMat.ts) sau header của Payload.
  rewrites: async () => {
    const goc = ((await rewritesGoc?.()) ?? []) as Rw[] | NhomRw;
    if (!ANH_DEV) return goc;
    const anh: Rw[] = [
      { source: "/wp-content/uploads/:duong*", destination: `${ANH_DEV}/wp-content/uploads/:duong*` },
      { source: "/media/:duong*", destination: `${ANH_DEV}/media/:duong*` },
    ];
    return Array.isArray(goc) ? { beforeFiles: anh, afterFiles: goc, fallback: [] } : { ...goc, beforeFiles: [...anh, ...(goc.beforeFiles ?? [])] };
  },
  headers: async () => [
    ...((await headersGoc?.()) ?? []).map((nhom) => ({ ...nhom, headers: nhom.headers.filter((h) => h.key.toLowerCase() !== "critical-ch") })),
    ...headerChongNhung(),
  ],
} satisfies NextConfig;
