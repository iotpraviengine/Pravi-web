import type { CollectionConfig, Field, FieldHook, TextFieldSingleValidation } from "payload";

import { docDaXuatBan, nhanVien } from "../access/quyen";
import { ghiNguoiSuaBo, truongNguoiSua } from "../fields/nguoiSua";
import { truongDungChung } from "../fields/truongDungChung";
import { anCongTrinhChuaXacMinh, TRUONG_CONG_TRINH_CAN_XAC_MINH, truongHoiDap, truongXacMinh, xacMinhLaiKhiSua } from "../fields/xacMinh";
import { PHIEN_BAN_CO_URL, vongDoiUrl, xemTruoc } from "../hooks/vongDoiUrl";
import { lamSachHtml } from "../lib/lamSachHtml";

/**
 * Công trình (T063). data-model.md: CongTrinh.buocDiemAnh, CongTrinh.dienTich, CongTrinh.nam, CongTrinh.baiViet.
 * - Có `baiViet` (bài dự án gốc): KHÔNG có trang riêng, không có bản ghi Đường dẫn; mọi liên kết trỏ tới URL của bài.
 * - Không có `baiViet`: bắt buộc CongTrinh.slug (+ CongTrinh.wpId, CongTrinh.dichKhiGo, CongTrinh.deNghiGo của trường
 *   dùng chung), có trang riêng với `DuongDan.loai = cong-trinh` qua hook vòng đời URL (T019).
 * Ô để trống (bước điểm ảnh, diện tích, năm) hiện "Chờ sếp điền" trên giao diện.
 */
const coBai = (d: Record<string, unknown> | undefined) => Boolean(d?.baiViet && (typeof d.baiViet !== "object" || (d.baiViet as { id?: unknown }).id));
const vd = vongDoiUrl("cong-trinh", "cong-trinh", { coTrangRieng: (doc) => !coBai(doc) });
const lamSach: FieldHook = ({ value }) => (typeof value === "string" ? lamSachHtml(value).html : value);

const slugKhiKhongCoBai: TextFieldSingleValidation = (value, { siblingData }) =>
  coBai(siblingData as Record<string, unknown>) || (typeof value === "string" && value.trim()) ? true : "Công trình không gắn bài dự án phải có đường dẫn riêng.";

const truong: Field[] = truongDungChung.map((f) =>
  "name" in f && f.name === "slug"
    ? ({
        ...f,
        required: false,
        validate: slugKhiKhongCoBai,
        admin: { ...f.admin, description: "Chỉ cần khi công trình KHÔNG gắn bài dự án (khi đó công trình có trang riêng ở đường dẫn này)." },
      } as Field)
    : f,
);

export const LOAI_KHONG_GIAN = [
  { label: "Hội trường", value: "hoi-truong" },
  { label: "Phòng họp", value: "phong-hop" },
  { label: "Sân khấu, sự kiện", value: "san-khau-su-kien" },
  { label: "Quảng cáo ngoài trời", value: "quang-cao-ngoai-troi" },
  { label: "Trường học, cơ quan", value: "truong-hoc-co-quan" },
  { label: "Tiệc cưới, nhà hàng", value: "tiec-cuoi-nha-hang" },
  { label: "Thể thao, công cộng", value: "the-thao-cong-cong" },
  { label: "Bar, karaoke", value: "bar-karaoke" },
  { label: "Nhà xưởng", value: "nha-xuong" },
];

export const CongTrinh: CollectionConfig = {
  slug: "cong-trinh",
  labels: { singular: "Công trình", plural: "Công trình" },
  admin: { useAsTitle: "ten", group: "Nội dung", defaultColumns: ["ten", "loaiKhongGian", "nam", "baiViet", "_status"], preview: xemTruoc("cong-trinh") },
  access: { read: docDaXuatBan, create: nhanVien, update: nhanVien, delete: nhanVien },
  versions: PHIEN_BAN_CO_URL,
  trash: true,
  defaultSort: "-ngay",
  fields: [
    { name: "ten", label: "Tên công trình (nơi lắp)", type: "text", required: true },
    { name: "diaDiem", label: "Địa điểm", type: "text" },
    { name: "loaiKhongGian", label: "Loại không gian", type: "select", options: LOAI_KHONG_GIAN, index: true },
    { name: "ngay", label: "Ngày hoàn thành / đăng", type: "date", index: true },
    { name: "buocDiemAnh", label: "Bước điểm ảnh (ví dụ P2.5)", type: "text", admin: { description: "Để trống: giao diện hiện \"Chờ sếp điền\"." } },
    { name: "dienTich", label: "Diện tích màn (m²)", type: "number", min: 0, admin: { description: "Để trống: giao diện hiện \"Chờ sếp điền\"." } },
    { name: "nam", label: "Năm", type: "number", min: 2000, max: 2100, admin: { description: "Để trống: giao diện hiện \"Chờ sếp điền\"." } },
    { name: "tomTat", label: "Tóm tắt", type: "textarea" },
    { name: "anh", label: "Ảnh (ảnh đầu là ảnh bìa)", type: "upload", relationTo: "media", hasMany: true },
    { name: "sanPhamDaDung", label: "Sản phẩm đã dùng", type: "relationship", relationTo: "san-pham", hasMany: true },
    {
      name: "baiViet",
      label: "Bài dự án gốc",
      type: "relationship",
      relationTo: "bai-viet",
      admin: { description: "Có bài thì công trình không có trang riêng: thẻ công trình trỏ tới bài này." },
    },
    {
      name: "noiDung",
      label: "Nội dung trang riêng (HTML, khi không có bài)",
      type: "textarea",
      maxLength: 200_000,
      admin: { rows: 12, condition: (_d, s) => !coBai(s) },
      hooks: { beforeChange: [lamSach] },
    },
    truongNguoiSua,
    ...truong,
    truongXacMinh("cấu hình thực tế, model đã lắp và việc khách cho phép công bố (kỹ thuật, đầu mối dự án)"),
    truongHoiDap,
  ],
  hooks: {
    ...vd,
    beforeChange: [...vd.beforeChange, ghiNguoiSuaBo, xacMinhLaiKhiSua([...TRUONG_CONG_TRINH_CAN_XAC_MINH])],
    // Khách (không đăng nhập): cấu hình + model đã lắp chưa xác minh bị ẩn (Codex P6-02). Chạy trước khi quyền trường bỏ
    // `xacMinh`, nên câu truy vấn có `select` phải chọn cả `xacMinh`.
    beforeRead: [({ doc, req }) => (req.user ? doc : anCongTrinhChuaXacMinh(doc))],
  },
};
