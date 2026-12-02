import { APIError, type CollectionConfig } from "payload";

import { daDangNhap, laAiBienTap, laQuanTri, quanTri, truongQuanTri } from "../access/quyen";
import { cookieDangNhap } from "../lib/cookieDangNhap";

/**
 * Người dùng trang quản trị (T010). data-model.md: NguoiDung.vaiTro.
 * Quyền: chỉ quản trị viên quản lý người dùng; ai cũng xem/sửa hồ sơ của chính mình (trừ vai trò).
 */
export const NguoiDung: CollectionConfig = {
  slug: "nguoi-dung",
  labels: { singular: "Người dùng", plural: "Người dùng" },
  admin: { useAsTitle: "email", group: "Hệ thống", defaultColumns: ["email", "ten", "vaiTro"] },
  auth: {
    // Khóa API cho tài khoản AI (21/11): AI không cần mật khẩu; quản trị viên tạo/tắt khóa trong hồ sơ tài khoản đó.
    useAPIKey: true,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    // 02/12: Secure khi site chạy https (src/lib/cookieDangNhap.ts); HttpOnly do Payload luôn đặt.
    cookies: cookieDangNhap(),
  },
  access: {
    read: ({ req }) => (laQuanTri(req) ? true : daDangNhap(req) ? { id: { equals: req.user!.id } } : false),
    create: quanTri,
    // AI biên tập không tự sửa hồ sơ (kể cả tự đổi/tạo khóa API) — chỉ quản trị viên.
    update: ({ req }) => (laQuanTri(req) ? true : daDangNhap(req) && !laAiBienTap(req) ? { id: { equals: req.user!.id } } : false),
    delete: quanTri,
    // AI biên tập chỉ dùng API, không vào giao diện quản trị.
    admin: ({ req }) => daDangNhap(req) && !laAiBienTap(req),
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
        { label: "AI biên tập (chỉ soạn nháp qua khóa API)", value: "ai-bien-tap" },
      ],
    },
  ],
};
