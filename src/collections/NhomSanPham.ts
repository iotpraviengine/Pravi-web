import type { CollectionConfig } from "payload";

import { docDaXuatBan, nhanVien } from "../access/quyen";
import { truongDungChung } from "../fields/truongDungChung";
import { vongDoiUrl } from "../hooks/vongDoiUrl";

/**
 * Nhóm sản phẩm (T032). data-model.md: NhomSanPham.slug, NhomSanPham.wpId, NhomSanPham.dichKhiGo, NhomSanPham.deNghiGo,
 * NhomSanPham.cha. Có trang công khai ở đúng URL cũ (vòng đời URL).
 */
export const NhomSanPham: CollectionConfig = {
  slug: "nhom-san-pham",
  labels: { singular: "Nhóm sản phẩm", plural: "Nhóm sản phẩm" },
  admin: { useAsTitle: "ten", group: "Nội dung", defaultColumns: ["ten", "slug", "cha", "_status"] },
  access: { read: docDaXuatBan, create: nhanVien, update: nhanVien, delete: nhanVien },
  versions: { drafts: true },
  trash: true,
  fields: [
    { name: "ten", label: "Tên nhóm", type: "text", required: true },
    { name: "moTa", label: "Mô tả", type: "textarea" },
    { name: "cha", label: "Nhóm cha", type: "relationship", relationTo: "nhom-san-pham" },
    { name: "anh", label: "Ảnh", type: "upload", relationTo: "media" },
    { name: "thuTu", label: "Thứ tự", type: "number", defaultValue: 100 },
    {
      name: "seo",
      label: "SEO",
      type: "group",
      fields: [
        { name: "tieuDe", label: "Tiêu đề SEO", type: "text" },
        { name: "moTa", label: "Mô tả SEO", type: "textarea" },
      ],
    },
    ...truongDungChung,
  ],
  hooks: vongDoiUrl("nhom-san-pham", "nhom-san-pham"),
};
