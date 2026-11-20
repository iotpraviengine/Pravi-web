"use client";

import { useDocumentInfo } from "@payloadcms/ui";
import { useEffect, useState } from "react";

/**
 * Bài đo Fable V3: sau khi xuất bản, biên tập viên mở được trang công khai ngay từ thanh bên. Địa chỉ đọc từ bảng Đường dẫn
 * (đúng địa chỉ khách đang vào, kể cả công trình dùng đường dẫn của bài dự án thì không có dòng riêng → không hiện).
 */
export function LienKetCongKhai() {
  const { id, collectionSlug, hasPublishedDoc, lastUpdateTime } = useDocumentInfo();
  const [slug, setSlug] = useState<string | null>(null);

  useEffect(() => {
    if (!id || !collectionSlug || !hasPublishedDoc) return;
    let huy = false;
    const q = `where[loai][equals]=${encodeURIComponent(collectionSlug)}&where[tro][equals]=${encodeURIComponent(String(id))}&limit=1&depth=0`;
    fetch(`/api/duong-dan?${q}`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { docs?: { slug: string }[] } | null) => {
        if (!huy) setSlug(j?.docs?.[0]?.slug ?? null);
      })
      .catch(() => undefined);
    return () => {
      huy = true;
    };
  }, [id, collectionSlug, hasPublishedDoc, lastUpdateTime]);

  if (!id) return null;
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>Trang công khai</div>
      {hasPublishedDoc && slug ? (
        <a href={`/${slug}/`} target="_blank" rel="noopener">
          Mở trang /{slug}/ ↗
        </a>
      ) : (
        <span style={{ color: "var(--theme-elevation-500)" }}>Chưa xuất bản — khách chưa thấy. Dùng biểu tượng ↗ (Xem trước) để xem bản nháp.</span>
      )}
    </div>
  );
}
