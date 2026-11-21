import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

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

export default withPayload(nextConfig);
