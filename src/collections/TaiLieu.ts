import type { CollectionConfig } from "payload";

import { congKhaiTruThungRac, nhanVien, quanTri } from "../access/quyen";

/**
 * Tài liệu (T033) — catalog PDF giữ đường dẫn cũ và tài liệu hãng dùng làm nguồn thông số.
 * data-model.md: TaiLieu.loai, TaiLieu.file, TaiLieu.hang, TaiLieu.checksum.
 * Tài liệu hãng chưa đăng lại trên web (chỉ dùng làm nguồn) có thể không có `file`, khi đó ghi `urlHang` hoặc `tenBan`.
 */
export const TaiLieu: CollectionConfig = {
  slug: "tai-lieu",
  labels: { singular: "Tài liệu", plural: "Tài liệu" },
  admin: { useAsTitle: "ten", group: "Nội dung", defaultColumns: ["ten", "loai", "hang"] },
  access: { read: congKhaiTruThungRac, create: nhanVien, update: nhanVien, delete: quanTri },
  trash: true,
  fields: [
    { name: "ten", label: "Tên tài liệu", type: "text", required: true },
    {
      name: "loai",
      label: "Loại",
      type: "select",
      required: true,
      defaultValue: "catalog",
      options: [
        { label: "Catalog", value: "catalog" },
        { label: "Datasheet / thông số hãng", value: "datasheet" },
        { label: "Hướng dẫn sử dụng", value: "huong-dan" },
      ],
    },
    { name: "hang", label: "Hãng", type: "relationship", relationTo: "thuong-hieu" },
    { name: "file", label: "Tệp (PDF đăng trên web)", type: "upload", relationTo: "media" },
    { name: "urlHang", label: "Đường dẫn tài liệu trên trang hãng", type: "text" },
    { name: "tenBan", label: "Phiên bản / ngày phát hành", type: "text", admin: { description: "Ví dụ: V1.17.0, 30/05/2026" } },
    { name: "checksum", label: "SHA-256 tệp gốc", type: "text", admin: { readOnly: true } },
    { name: "sanPham", label: "Sản phẩm liên quan", type: "relationship", relationTo: "san-pham", hasMany: true },
  ],
};
