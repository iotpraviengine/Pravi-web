import path from "node:path";
import type { CollectionConfig } from "payload";

import { congKhaiTruThungRac, nhanVien, quanTri, soanThao } from "../access/quyen";
import { chanMediaNguon, chanXoaMediaNguon } from "../hooks/baoVeMedia";
import { aiTaoMedia } from "../hooks/gioiHanAi";

/**
 * Ảnh và tệp (T012). data-model.md: Media.duongDanCu, Media.alt, Media.altTuDong.
 * - Ảnh tải lên mới: lưu vào MEDIA_DIR, Caddy phục vụ tĩnh ở /media/.
 * - Tệp WordPress cũ: KHÔNG tải lại; bản ghi chỉ trỏ tới đường dẫn gốc /wp-content/uploads/... (Caddy phục vụ),
 *   tạo bằng script nhập với `duongDanCu` và không kèm tệp.
 */
export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Ảnh / tệp", plural: "Ảnh và tệp" },
  admin: { useAsTitle: "alt", group: "Nội dung", defaultColumns: ["filename", "alt", "duongDanCu"] },
  access: { read: congKhaiTruThungRac, create: soanThao, update: nhanVien, delete: quanTri },
  trash: true,
  upload: {
    staticDir: path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.MEDIA_DIR ?? "media"),
    filesRequiredOnCreate: false,
    mimeTypes: ["image/*", "application/pdf"],
  },
  fields: [
    {
      name: "alt",
      label: "Mô tả ảnh (alt)",
      type: "text",
      validate: (value: unknown, { data }: { data: Record<string, unknown> }) => {
        // Bắt buộc với ảnh tạo mới; ảnh nhập từ WordPress được phép tạm thiếu (altTuDong).
        if (data?.duongDanCu || data?.altTuDong) return true;
        const laAnh = typeof data?.mimeType === "string" && data.mimeType.startsWith("image/");
        return !laAnh || (typeof value === "string" && value.trim().length > 0) || "Ảnh nội dung cần mô tả (alt).";
      },
    },
    {
      name: "altTuDong",
      label: "Alt lấy tự động khi nhập (cần sửa lại)",
      type: "checkbox",
      defaultValue: false,
      admin: { position: "sidebar" },
    },
    {
      name: "duongDanCu",
      label: "Đường dẫn gốc WordPress",
      type: "text",
      index: true,
      admin: { readOnly: true, position: "sidebar", description: "Ví dụ /wp-content/uploads/2024/05/catalog.pdf" },
    },
  ],
  hooks: {
    beforeOperation: [aiTaoMedia, chanMediaNguon],
    beforeDelete: [chanXoaMediaNguon],
    afterRead: [
      ({ doc }) => {
        // Tệp cũ: URL công khai chính là đường dẫn gốc (hiến pháp I).
        if (doc?.duongDanCu) doc.url = doc.duongDanCu;
        return doc;
      },
    ],
  },
};
