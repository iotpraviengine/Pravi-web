import type { CollectionConfig } from "payload";

import { docDaXuatBan, nhanVien } from "../access/quyen";
import { ghiNguoiSuaBo, truongNguoiSua } from "../fields/nguoiSua";
import { truongDungChung } from "../fields/truongDungChung";
import { PHIEN_BAN_CO_URL, vongDoiUrl, xemTruoc } from "../hooks/vongDoiUrl";

/**
 * Chuyên mục bài viết (T060). data-model.md: ChuyenMuc.slug, ChuyenMuc.wpId, ChuyenMuc.dichKhiGo, ChuyenMuc.deNghiGo.
 * Có trang công khai ở đúng URL cũ (danh sách bài, phân trang ?trang=). "Tin tức" cũ (/tin-tuc/) nay là tuyến cố định.
 */
const vd = vongDoiUrl("chuyen-muc", "chuyen-muc");

export const ChuyenMuc: CollectionConfig = {
  slug: "chuyen-muc",
  labels: { singular: "Chuyên mục", plural: "Chuyên mục" },
  admin: { useAsTitle: "ten", group: "Nội dung", defaultColumns: ["ten", "slug", "_status"], preview: xemTruoc("chuyen-muc") },
  access: { read: docDaXuatBan, create: nhanVien, update: nhanVien, delete: nhanVien },
  versions: PHIEN_BAN_CO_URL,
  trash: true,
  fields: [
    { name: "ten", label: "Tên chuyên mục", type: "text", required: true },
    { name: "moTa", label: "Mô tả", type: "textarea" },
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
    truongNguoiSua,
    ...truongDungChung,
  ],
  hooks: { ...vd, beforeChange: [...vd.beforeChange, ghiNguoiSuaBo] },
};
