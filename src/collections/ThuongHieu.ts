import type { CollectionConfig } from "payload";

import { truongXoaVinhVien } from "../fields/truongSuon";
import { lamSachHtml } from "../lib/lamSachHtml";
import { truongHoiDap, truongHoSoPhanPhoi, truongXacMinh, xacMinhLaiKhiSua } from "../fields/xacMinh";
import { baoVeThuongHieu, khoaXoaVinhVien } from "../hooks/baoVeNguon";

import { congKhaiTruThungRac, nhanVien, quanTri } from "../access/quyen";
import { lamMoi, tag } from "../lib/revalidate";

/**
 * Thương hiệu (T031) — trên giao diện gọi là "đối tác". data-model.md: ThuongHieu.vaiTro, ThuongHieu.trongTam,
 * ThuongHieu.dangBan, ThuongHieu.tenMienHang, ThuongHieu.hienTrangChu. Không có trang công khai riêng ở giai đoạn 2.
 */
export const ThuongHieu: CollectionConfig = {
  slug: "thuong-hieu",
  labels: { singular: "Thương hiệu", plural: "Thương hiệu (đối tác)" },
  admin: { useAsTitle: "ten", group: "Nội dung", defaultColumns: ["ten", "vaiTro", "trongTam", "dangBan"] },
  access: { read: congKhaiTruThungRac, create: nhanVien, update: nhanVien, delete: quanTri },
  trash: true,
  // Hợp đồng quyền-quan-tri: mọi thay đổi nội dung có lịch sử phiên bản (Codex P3-05 lượt 2).
  versions: { maxPerDoc: 50 },
  hooks: {
    beforeChange: [baoVeThuongHieu, xacMinhLaiKhiSua(["hoSoPhanPhoi"])],
    beforeDelete: [khoaXoaVinhVien],
    // T080: tên hãng nằm trong chỉ mục tìm kiếm của sản phẩm.
    afterChange: [() => lamMoi(tag.timKiem)],
    afterDelete: [() => lamMoi(tag.timKiem)],
  },
  fields: [
    truongXoaVinhVien,
    { name: "ten", label: "Tên", type: "text", required: true },
    { name: "slug", label: "Mã (không dấu)", type: "text", required: true, unique: true, index: true },
    {
      name: "vaiTro",
      label: "Vai trò của SKV",
      type: "select",
      defaultValue: "doi-tac",
      options: [
        { label: "Nhà phân phối chính thức", value: "nha-phan-phoi-chinh-thuc" },
        { label: "Đại lý", value: "dai-ly" },
        { label: "Đối tác", value: "doi-tac" },
      ],
    },
    { name: "huyHieu", label: "Dòng mô tả ngắn (huy hiệu)", type: "text" },
    { name: "gioiThieu", label: "Giới thiệu", type: "textarea" },
    // Mạnh 30/11 ("Thêm trường"): ảnh hãng công bố (sự kiện, đội ngũ, danh hiệu, giấy chứng nhận) — hiện thành dải ảnh trong
    // "Tìm hiểu thêm" ở trang hãng. Chỉ dùng ảnh hãng đăng công khai, ghi nguồn từng ảnh.
    {
      name: "anhGioiThieu",
      label: "Ảnh giới thiệu hãng",
      labels: { singular: "Ảnh", plural: "Ảnh" },
      type: "array",
      maxRows: 12,
      admin: { description: "Ảnh hãng đăng công khai (sự kiện, nhà máy, đội ngũ, danh hiệu). Mỗi ảnh ghi chú thích ngắn và đường dẫn trang nguồn." },
      fields: [
        { name: "anh", label: "Ảnh", type: "upload", relationTo: "media", required: true },
        { name: "chuThich", label: "Chú thích", type: "text", required: true, maxLength: 160 },
        { name: "nguonUrl", label: "Nguồn (đường dẫn trang của hãng)", type: "text" },
      ],
    },
    // Mạnh 30/11 (chốt hướng trang hãng): tối đa 8 sản phẩm tiêu biểu do người duyệt chọn, theo đúng thứ tự kéo thả. Trống thì
    // trang hãng không tự chọn — chỉ hiện liên kết sang kho Sản phẩm đã lọc hãng.
    {
      name: "sanPhamTieuBieu",
      label: "Sản phẩm tiêu biểu (tối đa 8, trang hãng)",
      type: "relationship",
      relationTo: "san-pham",
      hasMany: true,
      maxRows: 8,
      admin: { description: "Chọn và kéo thả thứ tự. Chỉ chọn sản phẩm của chính hãng này. Không ghi là \"bán chạy\" khi chưa có số liệu bán hàng." },
    },
    // Mạnh 30/11: "giữ giới thiệu ngắn ở đầu, khôi phục phần giới thiệu hãng đầy đủ có thể mở đọc". Trang hãng hiện trong mục
    // "Tìm hiểu thêm" (đóng sẵn) ngay dưới giới thiệu ngắn. HTML đi qua bộ làm sạch chung.
    {
      name: "gioiThieuDayDu",
      label: "Giới thiệu đầy đủ (HTML, mở đọc ở trang hãng)",
      type: "textarea",
      maxLength: 60_000,
      admin: { rows: 12 },
      hooks: { beforeChange: [({ value }) => (typeof value === "string" ? lamSachHtml(value).html : value)] },
    },
    { name: "logoNenToi", label: "Logo nền tối", type: "upload", relationTo: "media" },
    { name: "logoNenSang", label: "Logo nền sáng", type: "upload", relationTo: "media" },
    { name: "trongTam", label: "Hãng trọng tâm", type: "checkbox", defaultValue: false },
    { name: "dangBan", label: "Đang bán", type: "checkbox", defaultValue: true },
    {
      name: "tenMienHang",
      labels: { singular: "Tên miền", plural: "Tên miền" },
      label: "Tên miền tài liệu chính thức của hãng",
      type: "array",
      admin: { description: "Dùng để kiểm nguồn thông số dạng đường dẫn (ví dụ novastar.tech)." },
      fields: [{ name: "tenMien", label: "Tên miền", type: "text", required: true }],
    },
    { name: "hienTrangChu", label: "Hiện ở khối đối tác trang chủ", type: "checkbox", defaultValue: false },
    { name: "thuTu", label: "Thứ tự", type: "number", defaultValue: 100 },
    { name: "wpTermId", label: "Mã WordPress (thuộc tính thương hiệu)", type: "number", index: true, admin: { readOnly: true } },
    truongHoSoPhanPhoi,
    truongXacMinh("hồ sơ phân phối (đầu mối hãng giữ giấy)"),
    truongHoiDap,
  ],
};
