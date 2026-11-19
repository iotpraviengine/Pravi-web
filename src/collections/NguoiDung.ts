import { APIError, type CollectionConfig } from "payload";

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
  hooks: {
    beforeChange: [
      ({ operation, req, data }) => {
        // SKV-01: Payload cho đăng ký tài khoản ĐẦU TIÊN qua REST/admin với overrideAccess khi bảng rỗng — ai mở được web
        // trước khi có quản trị viên có thể chiếm quyền. Chỉ quản trị viên hoặc script khởi tạo tin cậy (context) được tạo
        // tài khoản. Production: thêm chặn first-register ở Caddy (T088) và tạo quản trị viên trước khi mở cổng.
        if (operation === "create" && !laQuanTri(req) && !req.context?.taoTaiKhoanHeThong)
          throw new APIError("Chỉ quản trị viên được tạo tài khoản.", 403, null, true);
        return data;
      },
    ],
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
