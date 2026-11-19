import { APIError, type CollectionConfig, type FieldHook } from "payload";

import { docDaXuatBan, nhanVien } from "../access/quyen";
import { truongDungChung } from "../fields/truongDungChung";
import { vongDoiUrl } from "../hooks/vongDoiUrl";
import { kiemNguon, suyBoLoc, thongSoCongKhai, type HangThongSo } from "../lib/thongSoCongKhai";

/**
 * Sản phẩm (T034, T035). data-model.md: SanPham.ten, SanPham.slug, SanPham.wpId, SanPham.dichKhiGo, SanPham.deNghiGo,
 * SanPham.thuongHieu, SanPham.nhom, SanPham.trangThai, SanPham.thayThe, SanPham.moTaNgan, SanPham.noiDung,
 * SanPham.noiDungGoc, SanPham.canDuyetVan, SanPham.thongSo, SanPham.boLoc.
 * Hiến pháp II: thông số chỉ hiện khi đã đối chiếu tài liệu hãng (kiểm nguồn theo loại khi lưu); mô tả không chứa thông số
 * — khi nhập, thông số cũ được tách sang `thongSo` (chưa đối chiếu) và HTML gốc giữ ở `noiDungGoc` (ẩn).
 */
const vd = vongDoiUrl("san-pham", "san-pham");

/**
 * Lọc khi KHÁCH đọc qua REST/GraphQL (không đăng nhập, không overrideAccess): API công khai không được trả thông số chưa
 * đối chiếu, cũng như văn còn số liệu chưa duyệt (hiến pháp II). Local API (overrideAccess) và nhân viên thấy đủ — nhờ
 * vậy cập nhật một phần trong script nhập không làm mất hàng chưa đối chiếu.
 */
const laKhach = (a: { req: { user?: unknown }; overrideAccess?: boolean }) => !a.req.user && !a.overrideAccess;
const chiThongSoCongKhai: FieldHook = (a) => (laKhach(a) ? thongSoCongKhai(a.value as HangThongSo[]) : a.value);
const anKhiCanDuyetVan: FieldHook = (a) => (laKhach(a) && a.siblingData?.canDuyetVan ? null : a.value);

export const SanPham: CollectionConfig = {
  slug: "san-pham",
  labels: { singular: "Sản phẩm", plural: "Sản phẩm" },
  admin: { useAsTitle: "ten", group: "Nội dung", defaultColumns: ["ten", "thuongHieu", "trangThai", "_status"] },
  access: { read: docDaXuatBan, create: nhanVien, update: nhanVien, delete: nhanVien },
  versions: { drafts: true },
  trash: true,
  fields: [
    { name: "ten", label: "Tên sản phẩm", type: "text", required: true },
    { name: "ma", label: "Mã model", type: "text", admin: { description: "Ví dụ: H5, VX1000" } },
    { name: "thuongHieu", label: "Hãng", type: "relationship", relationTo: "thuong-hieu", required: true },
    { name: "nhom", label: "Nhóm sản phẩm", type: "relationship", relationTo: "nhom-san-pham", hasMany: true, required: true, minRows: 1 },
    {
      name: "trangThai",
      label: "Tình trạng kinh doanh",
      type: "select",
      required: true,
      defaultValue: "con-ban",
      options: [
        { label: "Còn bán", value: "con-ban" },
        { label: "Ngừng bán", value: "ngung-ban" },
        { label: "Chưa bán", value: "chua-ban" },
      ],
    },
    { name: "thayThe", label: "Sản phẩm thay thế (khi ngừng bán)", type: "relationship", relationTo: "san-pham" },
    { name: "anh", label: "Ảnh (ảnh đầu là ảnh chính)", type: "upload", relationTo: "media", hasMany: true },
    { name: "moTaNgan", label: "Mô tả ngắn (không ghi thông số)", type: "textarea", hooks: { afterRead: [anKhiCanDuyetVan] } },
    // Bài sản phẩm WordPress có thể dài hơn giới hạn mặc định 40.000 ký tự của Payload (chỉ là kiểm hợp lệ, cột không giới hạn).
    { name: "noiDung", label: "Nội dung (HTML, không ghi thông số)", type: "textarea", maxLength: 500_000, admin: { rows: 14 }, hooks: { afterRead: [anKhiCanDuyetVan] } },
    {
      name: "canDuyetVan",
      label: "Còn số liệu kỹ thuật trong câu văn — cần duyệt trước khi hiện nội dung",
      type: "checkbox",
      defaultValue: false,
      admin: { position: "sidebar" },
    },
    {
      name: "noiDungGoc",
      label: "HTML gốc từ WordPress (chỉ đối chiếu)",
      type: "textarea",
      maxLength: 1_000_000,
      admin: { readOnly: true, condition: (d) => Boolean(d?.noiDungGoc) },
      access: { read: ({ req }) => Boolean(req.user) },
    },
    {
      name: "thongSo",
      label: "Bảng thông số",
      type: "array",
      admin: { description: "Chỉ hàng ĐÃ ĐỐI CHIẾU (có nguồn tài liệu hãng) mới hiện cho khách." },
      hooks: { afterRead: [chiThongSoCongKhai] },
      fields: [
        { name: "nhom", label: "Nhóm", type: "text" },
        { name: "ten", label: "Thông số", type: "text", required: true },
        { name: "giaTri", label: "Giá trị", type: "text", required: true },
        { name: "donVi", label: "Đơn vị", type: "text" },
        { name: "nguonTaiLieu", label: "Nguồn: tài liệu hãng", type: "relationship", relationTo: "tai-lieu" },
        { name: "nguonUrl", label: "Nguồn: đường dẫn trên trang hãng", type: "text" },
        {
          name: "trangThai",
          label: "Trạng thái",
          type: "select",
          required: true,
          defaultValue: "chua-doi-chieu",
          options: [
            { label: "Chưa đối chiếu (ẩn với khách)", value: "chua-doi-chieu" },
            { label: "Đã đối chiếu tài liệu hãng", value: "da-doi-chieu" },
          ],
        },
      ],
    },
    {
      name: "boLoc",
      label: "Giá trị lọc (tự suy từ thông số đã đối chiếu)",
      type: "group",
      admin: { readOnly: true },
      fields: [
        { name: "trongNhaNgoaiTroi", type: "select", options: ["trong-nha", "ngoai-troi", "ca-hai"].map((v) => ({ label: v, value: v })) },
        { name: "buocDiemAnh", type: "number" },
      ],
    },
    { name: "catalog", label: "Catalog / tài liệu tải về", type: "relationship", relationTo: "tai-lieu", hasMany: true },
    { name: "lienQuan", label: "Sản phẩm liên quan", type: "relationship", relationTo: "san-pham", hasMany: true },
    {
      name: "seo",
      label: "SEO",
      type: "group",
      fields: [
        { name: "tieuDe", label: "Tiêu đề SEO", type: "text" },
        { name: "moTa", label: "Mô tả SEO (không ghi thông số)", type: "textarea" },
      ],
    },
    ...truongDungChung,
  ],
  hooks: {
    ...vd,
    beforeChange: [
      ...vd.beforeChange,
      async ({ data, req }) => {
        // Hiến pháp II: kiểm nguồn từng hàng đã đối chiếu theo loại nguồn; suy giá trị lọc.
        const thongSo = (data?.thongSo ?? []) as HangThongSo[];
        if (thongSo.some((h) => h.trangThai === "da-doi-chieu")) {
          const hangId = typeof data.thuongHieu === "object" ? data.thuongHieu?.id : data.thuongHieu;
          const hang = hangId ? await req.payload.findByID({ collection: "thuong-hieu", id: hangId, depth: 0, overrideAccess: true, req }) : null;
          const tenMien = ((hang?.tenMienHang ?? []) as { tenMien: string }[]).map((t) => t.tenMien);
          const loi: string[] = [];
          for (const h of thongSo) {
            const idTl = typeof h.nguonTaiLieu === "object" && h.nguonTaiLieu ? h.nguonTaiLieu.id : h.nguonTaiLieu;
            const tl = idTl ? await req.payload.findByID({ collection: "tai-lieu", id: idTl, depth: 0, overrideAccess: true, req }) : null;
            const l = kiemNguon(h, hangId ?? null, tl ? { hang: typeof tl.hang === "object" ? tl.hang?.id : tl.hang, loai: tl.loai } : null, tenMien);
            if (l) loi.push(l);
          }
          if (loi.length) throw new APIError(`Thông số chưa có nguồn hợp lệ: ${loi.slice(0, 5).join(" ")}`, 400, null, true);
        }
        data.boLoc = suyBoLoc(thongSo);
        return data;
      },
    ],
  },
};
