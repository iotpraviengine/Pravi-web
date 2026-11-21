import type { GlobalConfig } from "payload";

import { nhanVien } from "../access/quyen";
import { danhDauKhoiPhuc, ghiNguoiKhoiPhuc, ghiNguoiSua, truongNguoiSua } from "../fields/nguoiSua";
import { lamMoi, tag } from "../lib/revalidate";

export type ViecLam = { ten: string; moTa?: string | null; url?: string | null };
export type ConSo = { so: string; nhan: string };
export type GioiThieuDuLieu = {
  tieuDe?: string | null;
  doan?: string | null;
  viecLam?: ViecLam[] | null;
  daThiCongCho?: string | null;
  conSo?: ConSo[] | null;
  lienKet?: string | null;
};

/**
 * Khối "Chúng tôi là ai" (người dùng chốt 21/11; sườn: khối "Vì sao chọn — ưu điểm của SKV" ở trang nhóm, "Năng lực, cam kết"
 * ở trang dịch vụ). Một nguồn dùng chung, sửa trong CMS. Chữ mặc định chỉ lấy từ trang Về SKV cũ và đoạn giới thiệu trang chủ
 * bản duyệt — không tự đặt số liệu; "Con số" để trống tới khi sếp điền (ô trống thì không hiện cho khách).
 */
export const GioiThieuSKV: GlobalConfig = {
  slug: "gioi-thieu-skv",
  label: "Giới thiệu SKV (Chúng tôi là ai)",
  admin: { group: "Cấu hình trang", description: "Hiện ở cuối trang nhóm sản phẩm và trang dịch vụ." },
  access: { read: () => true, update: nhanVien, readVersions: nhanVien },
  versions: { max: 50 },
  hooks: {
    beforeOperation: [danhDauKhoiPhuc],
    beforeChange: [ghiNguoiSua],
    afterChange: [ghiNguoiKhoiPhuc("gioi_thieu_skv", "_gioi_thieu_skv_v"), () => lamMoi(tag.global("gioi-thieu-skv"))],
  },
  fields: [
    truongNguoiSua,
    { name: "tieuDe", label: "Tiêu đề khối", type: "text", required: true, defaultValue: "Chúng tôi là ai" },
    {
      name: "doan",
      label: "Đoạn giới thiệu (2–3 câu, không số liệu chưa xác nhận)",
      type: "textarea",
      required: true,
      defaultValue:
        "SKV Lighting cung cấp và thi công trọn gói màn hình LED, đèn sân khấu, thiết bị hiệu ứng cho hội trường, sân khấu, sự kiện. Sản phẩm chính hãng, nguồn gốc rõ ràng, nhập khẩu chính ngạch, có bảo hành.",
    },
    {
      name: "viecLam",
      label: "Chúng tôi làm gì",
      labels: { singular: "Việc", plural: "Việc" },
      type: "array",
      maxRows: 4,
      defaultValue: [
        { ten: "Cung cấp thiết bị", moTa: "Màn hình LED, bộ xử lý hình ảnh, đèn sân khấu, thiết bị hiệu ứng và phụ kiện.", url: "/san-pham/" },
        { ten: "Tư vấn, thi công lắp đặt", moTa: "Màn hình LED, sân khấu, đèn và hiệu ứng cho hội trường, sự kiện, quảng cáo, karaoke, bar.", url: "/lap-dat-man-hinh-led/" },
        { ten: "Cho thuê, sửa chữa", moTa: "Cho thuê màn hình LED cho sự kiện; sửa chữa màn hình LED.", url: "/cho-thue-man-hinh-led/" },
      ],
      fields: [
        { name: "ten", label: "Tên việc", type: "text", required: true },
        { name: "moTa", label: "Một câu", type: "text" },
        { name: "url", label: "Đường dẫn trong web (tùy chọn, ví dụ /dich-vu/)", type: "text" },
      ],
    },
    { name: "daThiCongCho", label: "Đã thi công cho (tên khách tiêu biểu, cách nhau bằng ·)", type: "text", defaultValue: "Bộ Y tế · Học viện Quốc phòng · Bến xe Mỹ Đình" },
    {
      name: "conSo",
      label: "Con số (Chờ sếp điền)",
      labels: { singular: "Con số", plural: "Con số" },
      type: "array",
      maxRows: 4,
      admin: { description: "Ví dụ năm thành lập, số dự án đã làm. Chỉ điền số đã xác nhận. Để trống thì khối không hiện phần này." },
      fields: [
        { name: "so", label: "Số (ví dụ 2015, 300+)", type: "text", required: true },
        { name: "nhan", label: "Nghĩa (ví dụ năm thành lập)", type: "text", required: true },
      ],
    },
    { name: "lienKet", label: "Liên kết “Tìm hiểu về SKV”", type: "text", defaultValue: "/ve-skv-lighting/" },
  ],
};
