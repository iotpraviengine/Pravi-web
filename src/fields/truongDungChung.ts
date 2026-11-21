import type { Field, FieldAccess } from "payload";

import { daDangNhap, truongQuanTri } from "../access/quyen";

import { taoSlug } from "../lib/taoSlug";
import { truongXoaVinhVien } from "./truongSuon";

/**
 * Trường dùng chung cho mọi bộ có đường dẫn công khai (T015) — data-model.md mục "Trường dùng chung":
 * slug, wpId, dichKhiGo, deNghiGo (+ tungXuatBan, nguoiDuaVaoThungRac cho quyền khôi phục). Thùng rác dùng `trash: true`.
 * Quyền cấp trường (sửa sau rà soát Codex, SKV-05): khách không đọc được trường nội bộ; wpId chỉ hệ thống/script nhập ghi.
 */
const chiNhanVienDoc: FieldAccess = ({ req }) => daDangNhap(req);
const chiHeThongGhi: FieldAccess = ({ req }) => Boolean(req.context?.heThong || req.context?.nhapWordPress);

export const truongDungChung: Field[] = [
  {
    name: "slug",
    label: "Đường dẫn",
    type: "text",
    required: true,
    index: true,
    // Codex R-05: kiểm bắt buộc CỦA RIÊNG ô này cho phép trống khi đã có tên — trình duyệt không chặn nút Xuất bản; trên máy
    // chủ hook beforeValidate (chạy trước kiểm này) đã điền slug từ tên, nên giá trị lưu xuống không bao giờ trống.
    validate: (value: unknown, { data }: { data?: Record<string, unknown> }) => {
      if (typeof value === "string" && value.trim()) return true;
      const ten = data?.ten ?? data?.tieuDe;
      return typeof ten === "string" && ten.trim() ? true : "Cần Đường dẫn (hoặc điền Tên để hệ thống tự tạo).";
    },
    hooks: {
      // Bài đo Fable V1: để trống thì tự tạo từ tên khi lưu (kể cả bản nháp), không để bản nháp thiếu đường dẫn.
      beforeValidate: [({ value, data, originalDoc }) => {
        if (typeof value === "string" && value.trim()) return value.trim();
        const ten = data?.ten ?? data?.tieuDe ?? originalDoc?.ten ?? originalDoc?.tieuDe;
        return typeof ten === "string" && ten.trim() ? taoSlug(ten) : value;
      }],
    },
    admin: {
      position: "sidebar",
      description: "Để trống: tự tạo từ tên khi lưu. Chữ thường không dấu, số, gạch ngang (ví dụ novastar-h5). Đổi đường dẫn của trang đã xuất bản sẽ tự tạo chuyển hướng 301 từ địa chỉ cũ.",
    },
  },
  {
    name: "lienKetCongKhaiUi",
    type: "ui",
    admin: { position: "sidebar", components: { Field: "/components/admin/LienKetCongKhai#LienKetCongKhai" } },
  },
  {
    name: "wpId",
    label: "Mã WordPress",
    type: "number",
    index: true,
    access: { read: chiNhanVienDoc, create: chiHeThongGhi, update: chiHeThongGhi },
    admin: { readOnly: true, position: "sidebar", description: "Dùng khi nhập lại dữ liệu từ WordPress." },
  },
  {
    name: "slugCu",
    label: "Đường dẫn WordPress gốc",
    type: "text",
    access: { read: chiNhanVienDoc, create: chiHeThongGhi, update: chiHeThongGhi },
    admin: { readOnly: true, position: "sidebar", description: "Slug cũ có ký tự đặc biệt chỉ được giữ khi trùng đúng giá trị này." },
  },
  {
    name: "deNghiGo",
    label: "Đề nghị gỡ trang",
    type: "group",
    access: { read: chiNhanVienDoc },
    admin: { description: "Biên tập viên điền khi muốn gỡ trang đã xuất bản; trang vẫn mở cho tới khi quản trị viên duyệt." },
    fields: [
      { name: "lyDo", label: "Lý do", type: "textarea" },
      { name: "dichGoiY", label: "Trang thay thế gợi ý (đường dẫn)", type: "text" },
      { name: "nguoiDeNghi", label: "Người đề nghị", type: "relationship", relationTo: "nguoi-dung", admin: { readOnly: true } },
      { name: "thoiDiem", label: "Thời điểm", type: "date", admin: { readOnly: true } },
    ],
  },
  {
    // Bổ sung 20/11 (lệch số 8 giữa sườn và thiết kế 19/11): quản trị viên chọn gộp (301) hoặc gỡ hẳn (410).
    name: "cachGo",
    label: "Cách gỡ (quản trị viên)",
    type: "select",
    defaultValue: "gop",
    options: [
      { label: "Gộp vào trang tương đương (chuyển 301)", value: "gop" },
      { label: "Gỡ hẳn — không có trang thay thế (trả 410)", value: "go-han" },
    ],
    access: { read: chiNhanVienDoc, update: truongQuanTri, create: truongQuanTri },
    admin: {
      position: "sidebar",
      description: "Chỉ dùng khi gỡ trang đã xuất bản. Gỡ hẳn bị chặn nếu còn chuyển hướng trỏ vào trang này.",
    },
  },
  {
    name: "dichKhiGo",
    label: "Trang đích khi gỡ (quản trị viên)",
    type: "text",
    access: { read: chiNhanVienDoc, update: truongQuanTri, create: truongQuanTri },
    admin: {
      position: "sidebar",
      condition: (data) => data?.cachGo !== "go-han",
      description: "Bắt buộc khi gộp (đưa vào thùng rác hoặc ngừng xuất bản trang đã xuất bản). Phải là trang đang xuất bản, ví dụ /man-hinh-led-trong-nha/",
    },
  },
  {
    name: "tungXuatBan",
    type: "checkbox",
    defaultValue: false,
    access: { read: chiNhanVienDoc },
    admin: { hidden: true },
  },
  {
    name: "nguoiDuaVaoThungRac",
    type: "relationship",
    relationTo: "nguoi-dung",
    access: { read: chiNhanVienDoc },
    admin: { hidden: true },
  },
  truongXoaVinhVien,
];
