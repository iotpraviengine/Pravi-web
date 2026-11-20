"use client";

import { useAuth } from "@payloadcms/ui";

/** Nút "Xuất CSV" trên danh sách yêu cầu báo giá — chỉ quản trị viên thấy (máy chủ vẫn kiểm quyền và ghi nhật ký). */
export function NutXuatCsv() {
  const { user } = useAuth<{ vaiTro?: string }>();
  if (user?.vaiTro !== "quan-tri") return null;
  return (
    <div style={{ marginBottom: 16 }}>
      {/* Tải tệp từ API (không phải điều hướng trang) — dùng <a> thường. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className="btn btn--style-secondary btn--size-small" href="/api/yeu-cau-bao-gia/xuat-csv">
        Xuất CSV
      </a>
    </div>
  );
}
