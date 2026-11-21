"use client";

import { useRowLabel } from "@payloadcms/ui";

/**
 * Fable F-10: nhãn hàng của các danh sách menu khi thu gọn hiện chính "Chữ hiển thị" (và đường dẫn), không phải "Mục menu 01".
 */
export function NhanHang() {
  const { data, rowNumber } = useRowLabel<{ nhan?: string; url?: string }>();
  if (data?.nhan) return <span>{data.url ? `${data.nhan} — ${data.url}` : data.nhan}</span>;
  return <span>Mục {String((rowNumber ?? 0) + 1).padStart(2, "0")} (chưa có chữ)</span>;
}
