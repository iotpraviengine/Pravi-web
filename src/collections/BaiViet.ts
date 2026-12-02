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
    {
      name: "chuThichAnh",
      label: "Chú thích ảnh đại diện",
      type: "text",
      admin: { description: "Hiện dưới ảnh đầu bài. Mô tả ảnh cho người khiếm thị nhập ở trường Alt của ảnh trong thư viện." },
    },
    { name: "tomTat", label: "Mô tả ngắn (hiện dưới tiêu đề và ở danh sách bài)", type: "textarea" },
    /* ---- Mẫu bài viết chung (26/11, theo khung bài viết Luxwave) — mọi trường dưới đây tùy chọn: trống thì trang không hiện khối. ---- */
    {
      name: "traLoiNhanh",
      label: "Tóm tắt / Trả lời nhanh",
      type: "group",
      admin: { description: "Khối đầu thân bài: 1 đoạn 40–90 chữ trả lời thẳng câu hỏi của bài + vài ý chính. Để trống nếu bài không cần." },
      fields: [
        { name: "doan", label: "Đoạn trả lời nhanh", type: "textarea" },
        {
          name: "yChinh",
          label: "Ý chính",
          type: "array",
          labels: { singular: "Ý chính", plural: "Ý chính" },
          maxRows: 6,
          fields: [{ name: "y", label: "Ý", type: "text", required: true }],
        },
      ],
    },
    {
      name: "khoiLuuY",
      label: "Lưu ý, cảnh báo, mẹo",
      type: "array",
      labels: { singular: "Khối", plural: "Khối lưu ý" },
      admin: {
        description:
          "Hiện thành khối riêng sau nội dung bài. Muốn đặt khối giữa bài: trong Nội dung (HTML) dùng <aside class=\"luu-y\">…</aside> (hoặc canh-bao, meo, khuyen-nghi).",
        initCollapsed: true,
      },
      fields: [
        {
          name: "loai",
          label: "Loại",
          type: "select",
          required: true,
          defaultValue: "luu-y",
          options: [
            { label: "Lưu ý", value: "luu-y" },
            { label: "Cảnh báo", value: "canh-bao" },
            { label: "Mẹo", value: "meo" },
            { label: "Khuyến nghị", value: "khuyen-nghi" },
          ],
        },
        { name: "tieuDe", label: "Tiêu đề khối (tùy chọn)", type: "text" },
        { name: "noiDung", label: "Nội dung", type: "textarea", required: true },
      ],
    },
    {
      name: "nguonThamKhao",
      label: "Nguồn tham khảo",
      type: "array",
      labels: { singular: "Nguồn", plural: "Nguồn tham khảo" },
      admin: { description: "Tài liệu hãng, tiêu chuẩn, bài nghiên cứu đã dùng để viết bài. Chỉ ghi nguồn có thật, mở được.", initCollapsed: true },
      fields: [
        {
          type: "row",
          fields: [
            { name: "ten", label: "Tên nguồn", type: "text", required: true },
            {
              name: "loai",
              label: "Loại",
              type: "select",
              defaultValue: "nha-san-xuat",
              options: [
                { label: "Tài liệu hãng (datasheet)", value: "datasheet" },
                { label: "Nhà sản xuất", value: "nha-san-xuat" },
                { label: "Tiêu chuẩn", value: "tieu-chuan" },
                { label: "Nghiên cứu", value: "nghien-cuu" },
                { label: "Tin tức", value: "tin-tuc" },
              ],
            },
          ],
        },
        {
          name: "url",
          label: "Đường dẫn (URL)",
          type: "text",
          required: true,
          validate: (v: unknown) => (typeof v === "string" && /^https?:\/\/\S+$/i.test(v.trim()) ? true : "Nhập URL đầy đủ, bắt đầu bằng http:// hoặc https://"),
        },
        { name: "ghiChu", label: "Ghi chú (tùy chọn)", type: "text" },
      ],
    },
    {
      name: "baiLienQuan",
      label: "Bài liên quan",
      type: "relationship",
      relationTo: "bai-viet",
      hasMany: true,
      maxRows: 6,
      filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
      admin: { description: "Chọn tối đa 6 bài. Để trống: trang tự lấy bài cùng loại bài (kiến thức, so sánh…) rồi cùng chuyên mục." },
    },
    {
      // 02/12: CTA cuối bài theo chủ đề nằm ở dữ liệu bài; trống thì trang hiện CTA mặc định (Zalo, hotline, trang báo giá).
      name: "keuGoi",
      label: "Kêu gọi cuối bài (CTA)",
      type: "group",
      admin: { description: "Tùy chọn. Ví dụ tiêu đề: \"Cần chọn switcher cho camera, laptop và màn LED?\". Nút Zalo, gọi hotline, báo giá luôn lấy từ Thông tin liên hệ." },
      fields: [
        { name: "tieuDe", label: "Câu hỏi / tiêu đề", type: "text" },
        { name: "moTa", label: "Một câu mời", type: "textarea" },
        {
          type: "row",
          fields: [
            { name: "nhanLienKet", label: "Nhãn liên kết thêm (tùy chọn)", type: "text", admin: { description: "Ví dụ: Xem các dòng switcher" } },
            {
              name: "lienKet",
              label: "Đường dẫn nội bộ",
              type: "text",
              admin: { description: "Bắt đầu bằng /, ví dụ /switcher/" },
              validate: (v: unknown) => (!v || /^\/(?!\/)[^\s]*$/.test(String(v)) ? true : "Chỉ nhận đường dẫn nội bộ bắt đầu bằng /"),
            },
          ],
        },
      ],
    },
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
