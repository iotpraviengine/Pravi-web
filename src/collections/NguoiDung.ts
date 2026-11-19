import type { CollectionConfig } from "payload";

/**
 * Người dùng trang quản trị — bản đầu cho cổng kỹ thuật (T007/T009).
 * T010 hoàn thiện: quyền theo contracts/quyen-quan-tri.md, nhật ký thao tác.
 * data-model.md: NguoiDung.vaiTro.
 */
export const NguoiDung: CollectionConfig = {
  slug: "nguoi-dung",
  labels: { singular: "Người dùng", plural: "Người dùng" },
  admin: { useAsTitle: "email", group: "Hệ thống" },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
  },
  fields: [
    { name: "ten", label: "Họ tên", type: "text" },
    {
      name: "vaiTro",
      label: "Vai trò",
      type: "select",
      required: true,
      defaultValue: "bien-tap",
      options: [
        { label: "Quản trị viên", value: "quan-tri" },
        { label: "Biên tập viên", value: "bien-tap" },
      ],
    },
  ],
};
