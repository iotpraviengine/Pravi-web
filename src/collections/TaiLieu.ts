import type { CollectionConfig } from "payload";

import { truongXoaVinhVien } from "../fields/truongSuon";
import { truongXacMinh, xacMinhLaiKhiSua } from "../fields/xacMinh";
import { baoVeTaiLieu, khoaXoaVinhVien } from "../hooks/baoVeNguon";

import { congKhaiTruThungRac, nhanVien, quanTri } from "../access/quyen";
import { lamMoi, tag } from "../lib/revalidate";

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
  // Hợp đồng quyền-quan-tri: mọi thay đổi nội dung có lịch sử phiên bản (Codex P3-05 lượt 2).
  versions: { maxPerDoc: 50 },
  hooks: {
    beforeChange: [baoVeTaiLieu, xacMinhLaiKhiSua(["tenBan", "file", "sanPham", "hang"])],
    beforeDelete: [khoaXoaVinhVien],
    // P7-06: tài liệu đổi (thùng rác, tệp) làm thông số dẫn nguồn hết/hợp lệ → chỉ mục tìm kiếm (thông số đã đối chiếu) làm mới.
    afterChange: [() => lamMoi(tag.timKiem)],
    afterDelete: [() => lamMoi(tag.timKiem)],
  },
  fields: [
    truongXoaVinhVien,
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
    // Chỉ bộ nhập / hệ thống (Local API) ghi sau khi đối soát byte; khóa ghi qua REST/GraphQL (Codex P3-22).
    { name: "checksum", label: "SHA-256 tệp gốc", type: "text", admin: { readOnly: true }, access: { create: () => false, update: () => false } },
    { name: "sanPham", label: "Sản phẩm liên quan", type: "relationship", relationTo: "san-pham", hasMany: true },
    truongXacMinh("phiên bản, ngày, hãng và model áp dụng (kỹ thuật)"),
  ],
};
