import type { CollectionConfig } from "payload";

import { chiHeThong, nhanVien } from "../access/quyen";

/**
 * Bảng Đường dẫn (T016) — chỉ hệ thống ghi (hook vòng đời URL). data-model.md: DuongDan.slug, DuongDan.loai, DuongDan.tro.
 * Chỉ chứa bản đã xuất bản. `tro` là id tài liệu đích trong bộ sưu tập ứng với `loai`.
 */
export const LOAI_TRANG = [
  { label: "Sản phẩm", value: "san-pham" },
  { label: "Bài viết", value: "bai-viet" },
  { label: "Nhóm sản phẩm", value: "nhom-san-pham" },
  { label: "Chuyên mục", value: "chuyen-muc" },
  { label: "Trang", value: "trang" },
  { label: "Công trình", value: "cong-trinh" },
  { label: "Trang thử (cổng kỹ thuật — gỡ khi có bộ thật)", value: "cong-thu" },
];

export const DuongDan: CollectionConfig = {
  slug: "duong-dan",
  labels: { singular: "Đường dẫn", plural: "Đường dẫn" },
  admin: { useAsTitle: "slug", group: "Hệ thống", defaultColumns: ["slug", "loai", "tro"] },
  access: { read: nhanVien, create: chiHeThong, update: chiHeThong, delete: chiHeThong },
  fields: [
    { name: "slug", label: "Đường dẫn (không có / đầu cuối)", type: "text", required: true, unique: true, index: true },
    { name: "loai", label: "Loại trang", type: "select", required: true, options: LOAI_TRANG, index: true },
    { name: "tro", label: "Id tài liệu", type: "text", required: true, index: true },
  ],
};
