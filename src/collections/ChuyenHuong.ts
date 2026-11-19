import { APIError, type CollectionConfig } from "payload";

import { nhanVien, quanTri } from "../access/quyen";
import { khoaUrl } from "../hooks/giaoDichUrl";
import { khoaSomKhiGhi } from "../hooks/vongDoiUrl";
import { khoPayload } from "../hooks/khoPayload";
import { chuanBiChuyenHuong, LoiUrl, type LyDo } from "../lib/vongDoiUrl";
import { ghiNhatKy } from "./NhatKy";

/**
 * Chuyển hướng (T017). data-model.md: ChuyenHuong.tu, ChuyenHuong.den, ChuyenHuong.lyDo, ChuyenHuong.thucThe.
 * - Quản trị viên thêm/sửa/xóa; biên tập viên chỉ xem.
 * - Thêm/sửa thủ công đi qua lõi vòng đời URL trong giao dịch có khóa URL (src/hooks/giaoDichUrl.ts).
 * - lyDo = xoa-han: không có đích, proxy trả 410.
 * - thucThe: thực thể đã tạo bản ghi (đổi slug, gỡ) — chỉ chính thực thể đó được thu hồi URL này khi xuất bản lại.
 * Bản ghi do hook vòng đời URL tự tạo dùng req.context.heThong để bỏ qua kiểm tra lặp và nhật ký.
 */
export const LY_DO = [
  { label: "Gỡ (301 tới trang thay thế)", value: "go" },
  { label: "Gộp vào trang khác", value: "gop" },
  { label: "Đổi đường dẫn", value: "doi-slug" },
  { label: "Từ Rank Math (đợt 1)", value: "rank-math" },
  { label: "Đã xóa hẳn (410)", value: "xoa-han" },
];

const boiLoi = async <T>(fn: () => Promise<T>): Promise<T> => {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof LoiUrl) throw new APIError(e.message, 400, null, true);
    throw e;
  }
};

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
    { name: "den", label: "Đích (URL chuẩn, có / cuối, không có ?)", type: "text", index: true },
    { name: "lyDo", label: "Lý do", type: "select", required: true, options: LY_DO },
    {
      name: "thucThe",
      label: "Thực thể tạo (hệ thống)",
      type: "text",
      index: true,
      admin: { readOnly: true },
      access: { create: ({ req }) => Boolean(req.context?.heThong), update: ({ req }) => Boolean(req.context?.heThong) },
    },
    { name: "nguoiTao", label: "Người tạo", type: "relationship", relationTo: "nguoi-dung", admin: { readOnly: true } },
    { name: "ghiChu", label: "Ghi chú", type: "textarea" },
  ],
  hooks: {
    beforeOperation: [khoaSomKhiGhi],
    beforeChange: [
      async ({ data, originalDoc, operation, req }) => {
        if (req.context?.heThong) return data;
        return boiLoi(async () => {
          await khoaUrl(req);
          const kho = khoPayload(req.payload, req);
          const tu = operation === "update" ? String(originalDoc?.tu) : String(data.tu ?? "");
          const lyDo = (data.lyDo ?? originalDoc?.lyDo) as LyDo;
          const den = (data.den !== undefined ? data.den : originalDoc?.den ?? null) as string | null;
          const ch = await chuanBiChuyenHuong(kho, tu, den, lyDo, originalDoc?.id);
          return { ...data, tu: ch.tu, den: ch.den, nguoiTao: data.nguoiTao ?? req.user?.id ?? null };
        });
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (req.context?.heThong) return;
        await khoPayload(req.payload, req).tangPhienBan();
        await ghiNhatKy(req.payload, req, "sua-chuyen-huong", String(doc.tu), { operation, den: doc.den, lyDo: doc.lyDo });
      },
    ],
    beforeDelete: [
      async ({ req, context }) => {
        if (context?.heThong) return;
        await khoaUrl(req);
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
