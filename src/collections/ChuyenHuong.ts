import type { CollectionConfig } from "payload";

import { nhanVien, quanTri } from "../access/quyen";
import { khoPayload } from "../hooks/khoPayload";
import { chuanBiChuyenHuong, type LyDo } from "../lib/vongDoiUrl";
import { ghiNhatKy } from "./NhatKy";

/**
 * Chuyển hướng (T017). data-model.md: ChuyenHuong.tu, ChuyenHuong.den, ChuyenHuong.lyDo.
 * - Quản trị viên thêm/sửa/xóa; biên tập viên chỉ xem.
 * - Thêm/sửa thủ công đi qua lõi vòng đời URL (chuẩn hóa, cấm chuỗi/vòng, không trùng trang sống) — kiểm ở cuối
 *   cùng một giao dịch với thao tác.
 * - lyDo = xoa-han: không có đích, proxy trả 410.
 * Bản ghi do hook vòng đời URL tự tạo dùng context.heThong để bỏ qua kiểm tra lặp và nhật ký.
 */
export const LY_DO = [
  { label: "Gỡ (301 tới trang thay thế)", value: "go" },
  { label: "Gộp vào trang khác", value: "gop" },
  { label: "Đổi đường dẫn", value: "doi-slug" },
  { label: "Từ Rank Math (đợt 1)", value: "rank-math" },
  { label: "Đã xóa hẳn (410)", value: "xoa-han" },
];

export const ChuyenHuong: CollectionConfig = {
  slug: "chuyen-huong",
  labels: { singular: "Chuyển hướng", plural: "Chuyển hướng" },
  admin: { useAsTitle: "tu", group: "Hệ thống", defaultColumns: ["tu", "den", "lyDo", "updatedAt"] },
  access: { read: nhanVien, create: quanTri, update: quanTri, delete: quanTri },
  fields: [
    {
      name: "tu",
      label: "Đường dẫn cũ (không có / đầu cuối)",
      type: "text",
      required: true,
      unique: true,
      index: true,
      access: { update: ({ req }) => Boolean(req.context?.heThong) }, // nguồn không đổi sau khi tạo
    },
    { name: "den", label: "Đích (URL chuẩn, có / cuối)", type: "text", index: true },
    { name: "lyDo", label: "Lý do", type: "select", required: true, options: LY_DO },
    { name: "nguoiTao", label: "Người tạo", type: "relationship", relationTo: "nguoi-dung", admin: { readOnly: true } },
    { name: "ghiChu", label: "Ghi chú", type: "textarea" },
  ],
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, operation, req, context }) => {
        if (context?.heThong) return data;
        const kho = khoPayload(req.payload, req);
        const tu = operation === "update" ? String(originalDoc?.tu) : String(data.tu ?? "");
        const lyDo = (data.lyDo ?? originalDoc?.lyDo) as LyDo;
        const den = (data.den ?? originalDoc?.den ?? null) as string | null;
        const ch = await chuanBiChuyenHuong(kho, tu, den, lyDo, originalDoc?.id);
        return { ...data, tu: ch.tu, den: ch.den, nguoiTao: data.nguoiTao ?? req.user?.id ?? null };
      },
    ],
    afterChange: [
      async ({ doc, operation, req, context }) => {
        if (context?.heThong) return;
        await khoPayload(req.payload, req).tangPhienBan();
        await ghiNhatKy(req.payload, req, "sua-chuyen-huong", String(doc.tu), { operation, den: doc.den, lyDo: doc.lyDo });
      },
    ],
    afterDelete: [
      async ({ doc, req, context }) => {
        if (context?.heThong) return;
        await khoPayload(req.payload, req).tangPhienBan();
        await ghiNhatKy(req.payload, req, "sua-chuyen-huong", String(doc.tu), { operation: "delete" });
      },
    ],
  },
};
