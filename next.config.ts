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

export default {
  ...daBoc,
  // Fable rà LCP (21/11, docs/ra-soat-fable-lcp-21-11.md): withPayload gắn `Critical-CH: Sec-CH-Prefers-Color-Scheme` cho mọi
  // đường dẫn → Chrome bỏ lượt tải đầu và tải lại trang (+0,5–0,8 s LCP). Lọc riêng header này; giữ Accept-CH và Vary.
  // 02/12: thêm header chống nhúng (src/lib/headerBaoMat.ts) sau header của Payload.
  headers: async () => [
    ...((await headersGoc?.()) ?? []).map((nhom) => ({ ...nhom, headers: nhom.headers.filter((h) => h.key.toLowerCase() !== "critical-ch") })),
    ...headerChongNhung(),
  ],
} satisfies NextConfig;
