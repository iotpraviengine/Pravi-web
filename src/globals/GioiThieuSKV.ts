import { APIError, type GlobalConfig } from "payload";

import { nhanVien } from "../access/quyen";
import { danhDauKhoiPhuc, ghiNguoiKhoiPhuc, ghiNguoiSua, truongNguoiSua } from "../fields/nguoiSua";
import { soLieuTrongVan } from "../lib/phatHienSoLieu";
import { lamMoi, tag } from "../lib/revalidate";

export type ViecLam = { ten: string; moTa?: string | null; url?: string | null };
export type ConSo = { so: string; nhan: string };
type ConSoDayDu = ConSo & { id?: string; canCu?: string | null; nguoiXacMinh?: string | null; ngayXacMinh?: string | null };
/** Con số được hiện cho khách: có căn cứ, người xác nhận và ngày. */
export const conSoDaXacMinh = (c: ConSoDayDu) => Boolean(c.so && c.nhan && c.canCu && c.nguoiXacMinh && c.ngayXacMinh);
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
  admin: { group: "Cấu hình trang", description: "Hiện ở cuối mọi trang nhóm (loại thiết bị, hãng, giải pháp) và trang dịch vụ con (bản gọn: chỉ đoạn giới thiệu + khách tiêu biểu)." },
  access: { read: () => true, update: nhanVien, readVersions: nhanVien },
  versions: { max: 50 },
  hooks: {
    beforeOperation: [danhDauKhoiPhuc],
    beforeChange: [
      ghiNguoiSua,
      ({ data }) => {
        // Codex R-02: chữ giới thiệu không chứa số liệu (số đặt ở "Con số", có xác nhận). Cùng bộ dò với văn sản phẩm.
        const d = data as GioiThieuDuLieu;
        const van = [d.doan, d.daThiCongCho, ...(d.viecLam ?? []).flatMap((v) => [v.ten, v.moTa])].filter(Boolean).map((x) => `<p>${x}</p>`).join("");
        const so = soLieuTrongVan(van);
        if (so.length) throw new APIError(`Chữ giới thiệu còn số liệu ${so.slice(0, 5).map((s) => `"${s}"`).join(", ")}. Đưa con số vào mục "Con số" kèm căn cứ và người xác nhận.`, 400, null, true);
        return data;
      },
    ],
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
        { ten: "Tư vấn, thi công lắp đặt", moTa: "Màn hình LED, sân khấu, đèn và hiệu ứng cho hội trường, sự kiện, quảng cáo, karaoke, bar.", url: "/dich-vu/" },
        { ten: "Cho thuê, sửa chữa", moTa: "Cho thuê màn hình LED cho sự kiện; sửa chữa màn hình LED.", url: "/dich-vu/" },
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
      label: "Con số",
      labels: { singular: "Con số", plural: "Con số" },
      type: "array",
      maxRows: 4,
      admin: {
        description:
          "Ví dụ năm thành lập, số dự án đã làm. Chỉ hiện cho khách khi đã ghi căn cứ, người xác nhận và ngày (Codex R-02). Sửa số hoặc nghĩa mà không ghi ngày mới thì con số đó tự ẩn chờ xác nhận lại.",
      },
      hooks: {
        // Khách (không đăng nhập) chỉ đọc con số đã xác nhận — cả API global lẫn trang.
        afterRead: [({ value, req }) => (req.user ? value : ((value ?? []) as ConSoDayDu[]).filter(conSoDaXacMinh))],
        beforeChange: [
          ({ value, originalDoc }) => {
            const cu = new Map((((originalDoc as { conSo?: ConSoDayDu[] } | undefined)?.conSo ?? []) as ConSoDayDu[]).map((c) => [c.id, c]));
            return ((value ?? []) as ConSoDayDu[]).map((c) => {
              const o = c.id ? cu.get(c.id) : undefined;
              const doi = !o || o.so !== c.so || o.nhan !== c.nhan;
              return doi && (!o || o.ngayXacMinh === c.ngayXacMinh) ? { ...c, ngayXacMinh: null } : c;
            });
          },
        ],
      },
      fields: [
        { name: "so", label: "Số (ví dụ 2015, 300+)", type: "text", required: true },
        { name: "nhan", label: "Nghĩa (ví dụ năm thành lập)", type: "text", required: true },
        { name: "canCu", label: "Căn cứ (giấy phép kinh doanh, danh sách hợp đồng…)", type: "text" },
        {
          type: "row",
          fields: [
            { name: "nguoiXacMinh", label: "Người xác nhận", type: "text" },
            { name: "ngayXacMinh", label: "Ngày xác nhận", type: "date", admin: { date: { pickerAppearance: "dayOnly", displayFormat: "dd/MM/yyyy" } } },
          ],
        },
      ],
    },
    { name: "lienKet", label: "Liên kết “Tìm hiểu về SKV”", type: "text", defaultValue: "/ve-skv-lighting/" },
  ],
};
