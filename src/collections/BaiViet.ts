import type { CollectionConfig, FieldHook } from "payload";

import { docDaXuatBan, nhanVien, soanThao } from "../access/quyen";
import { aiChiSoanNhap, aiKhongXacMinh } from "../hooks/gioiHanAi";
import { ghiNguoiSuaBo, truongNguoiSua } from "../fields/nguoiSua";
import { truongDungChung } from "../fields/truongDungChung";
import { truongHoiDap } from "../fields/xacMinh";
import { PHIEN_BAN_CO_URL, vongDoiUrl, xemTruoc } from "../hooks/vongDoiUrl";
import { lamSachHtml } from "../lib/lamSachHtml";

/**
 * Bài viết (T061). data-model.md: BaiViet.slug, BaiViet.wpId, BaiViet.dichKhiGo, BaiViet.deNghiGo, BaiViet.ngayDang,
 * BaiViet.chuyenMuc, BaiViet.sanPhamLienQuan. Phiên bản nháp; trang công khai ở đúng URL cũ (FR-001).
 * Nội dung bài giữ nguyên từ WordPress (đã làm sạch HTML, liên kết nội bộ tương đối) — hiến pháp II chỉ áp cho thông số
 * sản phẩm. Khối "Sản phẩm liên quan" trên trang chỉ dùng tên, ảnh, đường dẫn sản phẩm đã xuất bản.
 */
const lamSach: FieldHook = ({ value }) => (typeof value === "string" ? lamSachHtml(value).html : value);
const vd = vongDoiUrl("bai-viet", "bai-viet");

export const BaiViet: CollectionConfig = {
  slug: "bai-viet",
  labels: { singular: "Bài viết", plural: "Bài viết" },
  admin: { useAsTitle: "tieuDe", group: "Nội dung", defaultColumns: ["tieuDe", "ngayDang", "slug", "_status"], preview: xemTruoc("bai-viet") },
  access: { read: docDaXuatBan, create: soanThao, update: soanThao, delete: nhanVien },
  versions: PHIEN_BAN_CO_URL,
  trash: true,
  defaultSort: "-ngayDang",
  fields: [
    { name: "tieuDe", label: "Tiêu đề", type: "text", required: true },
    {
      name: "ngayDang",
      label: "Ngày đăng",
      type: "date",
      required: true,
      index: true,
      defaultValue: () => new Date().toISOString(),
      admin: { position: "sidebar", date: { pickerAppearance: "dayAndTime" }, description: "Bài nhập từ WordPress giữ ngày đăng gốc." },
    },
    { name: "ngaySua", label: "Ngày sửa", type: "date", admin: { position: "sidebar", readOnly: true } },
    { name: "chuyenMuc", label: "Chuyên mục", type: "relationship", relationTo: "chuyen-muc", hasMany: true, index: true },
    // T114 (sườn, lệch #6–#7): mỗi bài 1 nơi hiển thị chính; loại bài quyết định khung và dữ liệu cho Google.
    {
      name: "loaiBai",
      label: "Loại bài",
      type: "select",
      defaultValue: "tin-tuc",
      index: true,
      options: [
        { label: "Tin sản phẩm & thị trường", value: "tin-tuc" },
        { label: "Tin đối ngoại (ký kết, chứng nhận)", value: "doi-ngoai" },
        { label: "Sự kiện & triển lãm", value: "su-kien" },
        { label: "Hoạt động nội bộ", value: "noi-bo" },
        { label: "Kiến thức (hướng dẫn chọn, lắp, vận hành)", value: "kien-thuc" },
        { label: "So sánh (model, công nghệ)", value: "so-sanh" },
        { label: "Dự án", value: "du-an" },
      ],
      admin: { position: "sidebar" },
    },
    {
      name: "mucChinh",
      label: "Mục hiển thị chính",
      type: "relationship",
      relationTo: "chuyen-muc",
      admin: { position: "sidebar", description: "Nơi bài hiện chính (đường dẫn vị trí). Các chuyên mục khác chỉ dẫn link về." },
    },
    {
      // Sườn khung "Bài tin tức / kiến thức": người viết · kỹ thuật duyệt · ngày cập nhật nội dung (khác ngày lưu kỹ thuật).
      type: "row",
      fields: [
        { name: "nguoiViet", label: "Người viết", type: "text" },
        { name: "kyThuatDuyet", label: "Kỹ thuật duyệt", type: "text" },
        { name: "ngayCapNhatNoiDung", label: "Ngày cập nhật nội dung", type: "date", admin: { date: { pickerAppearance: "dayOnly", displayFormat: "dd/MM/yyyy" } } },
      ],
    },
    { name: "anhDaiDien", label: "Ảnh đại diện", type: "upload", relationTo: "media" },
    { name: "tomTat", label: "Tóm tắt (hiện ở danh sách bài)", type: "textarea" },
    { name: "noiDung", label: "Nội dung (HTML)", type: "textarea", maxLength: 500_000, admin: { rows: 18 }, hooks: { beforeChange: [lamSach] } },
    { name: "tepDinhKem", label: "Tệp đính kèm (PDF)", type: "relationship", relationTo: "tai-lieu", hasMany: true },
    { name: "sanPhamLienQuan", label: "Sản phẩm liên quan", type: "relationship", relationTo: "san-pham", hasMany: true },
    {
      name: "seo",
      label: "SEO",
      type: "group",
      fields: [
        { name: "tieuDe", label: "Tiêu đề SEO", type: "text" },
        { name: "moTa", label: "Mô tả SEO", type: "textarea" },
      ],
    },
    truongNguoiSua,
    ...truongDungChung,
    truongHoiDap,
  ],
  hooks: {
    ...vd,
    // Tài khoản AI biên tập: chỉ soạn nháp, không đụng phần xác minh (src/hooks/gioiHanAi.ts).
    beforeOperation: [aiChiSoanNhap, ...vd.beforeOperation],
    beforeChange: [
      aiKhongXacMinh,
      ...vd.beforeChange,
      ghiNguoiSuaBo,
      ({ data, originalDoc, req }) => {
        // Ngày sửa: bộ nhập đặt theo post_modified của WordPress; sửa trong CMS thì là lúc lưu.
        if (!req.context?.nhapWordPress && originalDoc) data.ngaySua = new Date().toISOString();
        return data;
      },
    ],
  },
};
