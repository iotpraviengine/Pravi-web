import type { Field } from "payload";

const chiNhanVienDoc = ({ req }: { req: { user?: unknown } }) => Boolean(req.user);

/**
 * Giá trị bước nhập `suon` đã áp lần trước (Fable S-01): lần chạy sau chỉ ghi trường còn đúng giá trị đó — trường đã được
 * biên tập sửa trong CMS thì giữ nguyên và báo xung đột. Khách không đọc được; không sửa từ CMS.
 */
export const truongSuonDaAp: Field = {
  name: "suonDaAp",
  label: "Sườn đã áp",
  type: "json",
  access: { read: chiNhanVienDoc, create: () => false, update: () => false },
  admin: { hidden: true },
};

/** Mã cố định của nhóm do sườn tạo (Fable S-02): nhận ra nhóm cả khi biên tập đã đổi slug. */
export const truongMaSuon: Field = {
  name: "maSuon",
  label: "Mã nhóm trong sườn",
  type: "text",
  index: true,
  access: { read: chiNhanVienDoc, create: () => false, update: () => false },
  admin: { hidden: true },
};

/**
 * T073 — khối "Xóa vĩnh viễn" (xác nhận hai bước) ở thanh bên trang của mục đang trong thùng rác; chỉ quản trị viên thấy
 * (component tự ẩn), máy chủ kiểm lại mọi điều kiện.
 */
export const truongXoaVinhVien: Field = {
  name: "xoaVinhVienUi",
  type: "ui",
  admin: {
    position: "sidebar",
    condition: (data) => Boolean(data?.deletedAt),
    components: { Field: "/components/admin/XoaVinhVien#XoaVinhVien" },
  },
};
