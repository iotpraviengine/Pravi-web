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
    {
      // 05/12 (Mạnh duyệt): ảnh hiện trên thẻ trước khi khách bấm — chọn riêng theo tiêu chí ảnh đại diện (rõ chủ thể ở cỡ nhỏ,
      // nét, sáng, nền gọn, ít chữ), có thể khác ảnh đầu thư viện. Gợi ý: .scratch/anh-dai-dien/bao-cao.html. Trống: dùng ảnh đầu.
      name: "anhDaiDien",
      label: "Ảnh đại diện (thẻ danh sách)",
      type: "upload",
      relationTo: "media",
      admin: { description: "Ảnh hiện trên thẻ ở trang Dự án, trang chủ, dự án liên quan. Để trống: dùng ảnh đầu tiên ở trên." },
    },
    { name: "sanPhamDaDung", label: "Sản phẩm đã dùng", type: "relationship", relationTo: "san-pham", hasMany: true },
    {
      // Hồ sơ công trình (01/12, Mạnh: "khách nhìn nhanh biết SKV làm gì, quy mô, kết quả"): biên tập từ bài dự án gốc, chỉ dữ
      // kiện bài có. Trống hết thì trang dự án hiện nội dung bài như cũ. Không thay phần cần xác minh ở trên (bước điểm ảnh,
      // diện tích, sản phẩm đã dùng vẫn chỉ hiện khi kỹ thuật xác minh).
      type: "collapsible",
      label: "Hồ sơ công trình",
      admin: { initCollapsed: true },
      fields: [
        {
          name: "vaiTro",
          label: "Vai trò của SKV",
          type: "select",
          options: [
            { label: "Thi công tại công trình", value: "thi-cong" },
            { label: "Cung cấp thiết bị cho đối tác", value: "cung-cap" },
          ],
        },
        { name: "hangMuc", label: "Hạng mục SKV thực hiện", type: "text" },
        { name: "moDau", label: "Câu mở đầu (1–2 câu, chỉ dữ kiện)", type: "textarea" },
        {
          name: "thongTinNhanh",
          label: "Thông tin nhanh (màn hình, kích thước, số lượng, thời gian…)",
          type: "array",
          fields: [
            { name: "nhan", label: "Nhãn", type: "text", required: true },
            { name: "giaTri", label: "Giá trị", type: "text", required: true },
          ],
        },
        { name: "yeuCau", label: "Yêu cầu thực tế", type: "array", fields: [{ name: "doan", label: "Đoạn", type: "textarea", required: true }] },
        { name: "giaiPhap", label: "Giải pháp SKV triển khai", type: "array", fields: [{ name: "doan", label: "Đoạn", type: "textarea", required: true }] },
        { name: "ketQua", label: "Kết quả bàn giao", type: "array", fields: [{ name: "doan", label: "Đoạn", type: "textarea", required: true }] },
        {
          name: "cauHinh",
          label: "Cấu hình kỹ thuật thực tế",
          type: "array",
          fields: [
            { name: "hangMuc", label: "Hạng mục", type: "text", required: true },
            { name: "thietBi", label: "Thiết bị / thông số", type: "text", required: true },
          ],
        },
        {
          name: "moRong",
          label: "Bảng tham khảo mở rộng",
          type: "group",
          fields: [
            { name: "tieuDe", label: "Tiêu đề", type: "text" },
            { name: "bang", label: "Bảng (mảng các hàng, hàng đầu là tiêu đề cột)", type: "json" },
          ],
        },
        {
          name: "video",
          label: "Video",
          type: "array",
          fields: [
            { name: "youtubeId", label: "Mã video YouTube", type: "text", required: true },
            { name: "moTa", label: "Mô tả", type: "text" },
          ],
        },
        {
          name: "album",
          label: "Album ảnh (có chú thích)",
          type: "array",
          fields: [
            { name: "anh", label: "Ảnh trong thư viện", type: "upload", relationTo: "media" },
            { name: "duongDan", label: "Hoặc đường dẫn ảnh (ảnh bài cũ)", type: "text" },
            {
              name: "loai",
              label: "Loại ảnh",
              type: "select",
              defaultValue: "hoan-thien",
              options: [
                { label: "Hoàn thiện", value: "hoan-thien" },
                { label: "Thi công", value: "thi-cong" },
                { label: "Bản vẽ", value: "ban-ve" },
                { label: "Thiết bị", value: "thiet-bi" },
                { label: "Khác", value: "khac" },
              ],
            },
            { name: "chuThich", label: "Chú thích", type: "text" },
            { name: "laBia", label: "Ảnh đại diện", type: "checkbox" },
          ],
        },
      ],
    },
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
