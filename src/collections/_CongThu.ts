import type { CollectionConfig } from "payload";

/**
 * Bộ sưu tập THỬ cho cổng kỹ thuật T009 — gỡ sau khi các bộ thật (Phase 2–3) thay thế.
 * Một tài liệu = một trang ở `/<slug>/` (slug có thể nhiều tầng, ví dụ `ve-skv/tuyen-dung`).
 * Nếu có `chuyenToi` thì tài liệu là một chuyển hướng 301 thử từ `/<slug>/` tới `chuyenToi`.
 * Nếu `xoaHan` thì là URL đã gỡ hẳn (410).
 */
export const CongThu: CollectionConfig = {
  slug: "cong-thu",
  labels: { singular: "Trang thử", plural: "Trang thử (cổng kỹ thuật)" },
  admin: { useAsTitle: "tieuDe", group: "Hệ thống" },
  access: { read: () => true },
  fields: [
    { name: "tieuDe", label: "Tiêu đề", type: "text", required: true },
    { name: "slug", label: "Đường dẫn", type: "text", required: true, unique: true, index: true },
    { name: "chuyenToi", label: "Chuyển 301 tới (URL chuẩn)", type: "text" },
    { name: "xoaHan", label: "Đã gỡ hẳn (410)", type: "checkbox", defaultValue: false },
  ],
};
