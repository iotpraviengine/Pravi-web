import type { Field } from "payload";

import { truongQuanTri } from "../access/quyen";

/**
 * Trường dùng chung cho mọi bộ có đường dẫn công khai (T015) — data-model.md mục "Trường dùng chung":
 * slug, wpId, dichKhiGo, deNghiGo. Thùng rác dùng `trash: true` có sẵn của Payload (không cần daXoa).
 * Kiểm slug dành riêng / trùng nằm ở lõi vòng đời URL khi xuất bản (src/lib/vongDoiUrl.ts).
 */
export const truongDungChung: Field[] = [
  {
    name: "slug",
    label: "Đường dẫn",
    type: "text",
    required: true,
    index: true,
    admin: {
      position: "sidebar",
      description: "Ví dụ: novastar-h5 (không dấu, nối bằng gạch ngang). Đổi đường dẫn của trang đã xuất bản sẽ tự tạo chuyển hướng 301 từ địa chỉ cũ.",
    },
  },
  {
    name: "wpId",
    label: "Mã WordPress",
    type: "number",
    index: true,
    admin: { readOnly: true, position: "sidebar", description: "Dùng khi nhập lại dữ liệu từ WordPress." },
  },
  {
    name: "deNghiGo",
    label: "Đề nghị gỡ trang",
    type: "group",
    admin: { description: "Biên tập viên điền khi muốn gỡ trang đã xuất bản; trang vẫn mở cho tới khi quản trị viên duyệt." },
    fields: [
      { name: "lyDo", label: "Lý do", type: "textarea" },
      { name: "dichGoiY", label: "Trang thay thế gợi ý (đường dẫn)", type: "text" },
      { name: "nguoiDeNghi", label: "Người đề nghị", type: "relationship", relationTo: "nguoi-dung", admin: { readOnly: true } },
      { name: "thoiDiem", label: "Thời điểm", type: "date", admin: { readOnly: true } },
    ],
  },
  {
    name: "dichKhiGo",
    label: "Trang đích khi gỡ (quản trị viên)",
    type: "text",
    access: { update: truongQuanTri, create: truongQuanTri },
    admin: {
      position: "sidebar",
      description: "Bắt buộc khi gỡ (đưa vào thùng rác hoặc ngừng xuất bản) trang đã xuất bản. Ví dụ /man-hinh-led-trong-nha/",
    },
  },
];
