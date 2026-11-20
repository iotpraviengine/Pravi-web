import type { GlobalConfig } from "payload";

import { quanTri } from "../access/quyen";
import { ghiNhatKy } from "../collections/NhatKy";

/**
 * Cấu hình (T048) — chỉ quản trị. data-model.md global `cau-hinh`: email nhận thông báo báo giá. Khóa SMTP ở biến môi
 * trường, không lưu trong CMS. Mỗi lần sửa ghi nhật ký `sua-cau-hinh`.
 */
export const CauHinh: GlobalConfig = {
  slug: "cau-hinh",
  label: "Cấu hình",
  admin: { group: "Hệ thống" },
  access: { read: quanTri, update: quanTri },
  fields: [
    {
      name: "emailNhanBaoGia",
      labels: { singular: "Email", plural: "Email" },
      label: "Email nhận thông báo yêu cầu báo giá",
      type: "array",
      minRows: 1,
      defaultValue: [{ email: "sales@skv.lighting" }],
      fields: [{ name: "email", label: "Email", type: "email", required: true }],
      admin: { description: "Mỗi yêu cầu báo giá mới gửi một email tới các địa chỉ này. Máy chủ SMTP cấu hình ở biến môi trường." },
    },
  ],
  hooks: {
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        await ghiNhatKy(req.payload, req, "sua-cau-hinh", "cau-hinh", {
          truoc: (previousDoc?.emailNhanBaoGia ?? []).map((x: { email: string }) => x.email),
          sau: (doc?.emailNhanBaoGia ?? []).map((x: { email: string }) => x.email),
        });
      },
    ],
  },
};
