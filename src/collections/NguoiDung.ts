import type { CollectionConfig } from "payload";

import { daDangNhap, laQuanTri, quanTri, truongQuanTri } from "../access/quyen";

/**
 * Người dùng trang quản trị (T010). data-model.md: NguoiDung.vaiTro.
 * Quyền: chỉ quản trị viên quản lý người dùng; ai cũng xem/sửa hồ sơ của chính mình (trừ vai trò).
 */
export const NguoiDung: CollectionConfig = {
  slug: "nguoi-dung",
  labels: { singular: "Người dùng", plural: "Người dùng" },
  admin: { useAsTitle: "email", group: "Hệ thống", defaultColumns: ["email", "ten", "vaiTro"] },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
  },
  access: {
    read: ({ req }) => (laQuanTri(req) ? true : daDangNhap(req) ? { id: { equals: req.user!.id } } : false),
    create: quanTri,
    update: ({ req }) => (laQuanTri(req) ? true : daDangNhap(req) ? { id: { equals: req.user!.id } } : false),
    delete: quanTri,
    admin: ({ req }) => daDangNhap(req),
  },
  fields: [
    { name: "ten", label: "Họ tên", type: "text" },
    {
      name: "vaiTro",
      label: "Vai trò",
      type: "select",
      required: true,
      defaultValue: "bien-tap",
      saveToJWT: true,
      access: { update: truongQuanTri, create: truongQuanTri },
      options: [
        { label: "Quản trị viên", value: "quan-tri" },
        { label: "Biên tập viên", value: "bien-tap" },
      ],
    },
  ],
};
