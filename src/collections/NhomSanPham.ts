import { APIError, type CollectionConfig, type FieldHook } from "payload";

import { docDaXuatBan, nhanVien } from "../access/quyen";
import { truongDungChung } from "../fields/truongDungChung";
import { truongMaSuon, truongSuonDaAp } from "../fields/truongSuon";
import { truongHoiDap } from "../fields/xacMinh";
import { PHIEN_BAN_CO_URL, vongDoiUrl, xemTruoc } from "../hooks/vongDoiUrl";
import { soLieuTrongVan } from "../lib/phatHienSoLieu";

/**
 * Mô tả và SEO nhóm là văn: nhập từ WordPress thì CHƯA duyệt (Codex P3-18). Khách chỉ đọc khi `canDuyetVan` đọc được và
 * bằng false; SEO khi chưa duyệt là câu tự sinh không số liệu. Quyền đọc trường cũng chặn khách lọc/sắp xếp theo văn.
 */
type DocAccess = { req: { user?: unknown }; doc?: Record<string, unknown> };
const docVanDaDuyet = ({ req, doc }: DocAccess) => Boolean(req.user) || doc?.canDuyetVan === false;
const docKhiCoTaiLieu = ({ req, doc }: DocAccess) => Boolean(req.user) || Boolean(doc);
const laKhach = (a: { req: { user?: unknown }; overrideAccess?: boolean }) => !a.req.user && !a.overrideAccess;
const seoNhomChoKhach: FieldHook = (a) => {
  if (!laKhach(a)) return a.value;
  if (a.siblingData?.canDuyetVan === false) return a.value;
  const ten = String(a.siblingData?.ten ?? "");
  return { tieuDe: null, moTa: ten ? `${ten} do SKV Lighting phân phối, tư vấn và lắp đặt. Xem các sản phẩm trong nhóm và liên hệ để nhận báo giá.` : null };
};

/**
 * Nhóm sản phẩm (T032). data-model.md: NhomSanPham.slug, NhomSanPham.wpId, NhomSanPham.dichKhiGo, NhomSanPham.deNghiGo,
 * NhomSanPham.cha. Có trang công khai ở đúng URL cũ (vòng đời URL).
 */
const vd = vongDoiUrl("nhom-san-pham", "nhom-san-pham");

/** Giá trị ASCII (Payload select có dấu làm hỏng schema GraphQL — ghi chú Phase 4). */
export const LOAI_NHOM = [
  { giaTri: "loai-thiet-bi", nhan: "Loại thiết bị (menu Sản phẩm)" },
  { giaTri: "ung-dung", nhan: "Ứng dụng (mục Giải pháp)" },
  { giaTri: "hang", nhan: "Hãng (mục Thương hiệu)" },
  { giaTri: "dong", nhan: "Dòng sản phẩm của hãng" },
  { giaTri: "khac", nhan: "Khác (không hiện ở menu)" },
] as const;

export const NhomSanPham: CollectionConfig = {
  slug: "nhom-san-pham",
  labels: { singular: "Nhóm sản phẩm", plural: "Nhóm sản phẩm" },
  admin: { useAsTitle: "ten", group: "Nội dung", defaultColumns: ["ten", "slug", "cha", "_status"], preview: xemTruoc("nhom-san-pham") },
  access: { read: docDaXuatBan, create: nhanVien, update: nhanVien, delete: nhanVien },
  versions: PHIEN_BAN_CO_URL,
  trash: true,
  fields: [
    { name: "ten", label: "Tên nhóm", type: "text", required: true },
    { name: "moTa", label: "Mô tả (không ghi thông số)", type: "textarea", access: { read: docVanDaDuyet } },
    {
      name: "canDuyetVan",
      label: "Văn chưa duyệt — chưa hiện mô tả, SEO cũ cho khách",
      type: "checkbox",
      // Như SanPham (bài đo Fable V2): tạo mới không bật cờ; hook tự bật khi văn có số liệu; bộ nhập/suon ghi true tường minh.
      defaultValue: false,
      admin: { position: "sidebar" },
    },
    { name: "cha", label: "Nhóm cha", type: "relationship", relationTo: "nhom-san-pham" },
    {
      // Sườn web SKV mới (FR-018): Sản phẩm chia theo LOẠI THIẾT BỊ; danh mục ứng dụng cũ thuộc Giải pháp; danh mục hãng là
      // trang thương hiệu, dòng (series) là con của hãng.
      name: "loaiNhom",
      label: "Loại nhóm",
      type: "select",
      required: true,
      defaultValue: "loai-thiet-bi",
      options: LOAI_NHOM.map((x) => ({ label: x.nhan, value: x.giaTri })),
      admin: { position: "sidebar", description: "Loại thiết bị hiện ở menu Sản phẩm; Ứng dụng hiện ở Giải pháp; Hãng ở Thương hiệu." },
    },
    truongSuonDaAp,
    truongMaSuon,
    { name: "anh", label: "Ảnh", type: "upload", relationTo: "media" },
    { name: "thuTu", label: "Thứ tự", type: "number", defaultValue: 100 },
    {
      name: "seo",
      label: "SEO",
      type: "group",
      access: { read: docKhiCoTaiLieu },
      hooks: { afterRead: [seoNhomChoKhach] },
      fields: [
        { name: "tieuDe", label: "Tiêu đề SEO", type: "text" },
        { name: "moTa", label: "Mô tả SEO", type: "textarea" },
      ],
    },
    ...truongDungChung,
    truongHoiDap,
  ],
  hooks: {
    ...vd,
    beforeChange: [
      ...vd.beforeChange,
      ({ data, originalDoc, req, operation }) => {
        // Cùng quy tắc với sản phẩm: không duyệt được văn còn số liệu; văn đổi mà có số liệu → tự bật cờ.
        if (req.context?.nhapWordPress) return data;
        const lay = (k: string) => (data[k] !== undefined ? data[k] : originalDoc?.[k]);
        const seo = (lay("seo") ?? {}) as { tieuDe?: string | null; moTa?: string | null };
        const soLieu = soLieuTrongVan(`<p>${lay("moTa") ?? ""}</p><p>${seo.tieuDe ?? ""}</p><p>${seo.moTa ?? ""}</p>`);
        const duyet = operation === "update" && data.canDuyetVan === false;
        if (duyet && soLieu.length)
          throw new APIError(`Chưa thể duyệt văn nhóm: còn số liệu ${soLieu.slice(0, 5).map((s) => `"${s}"`).join(", ")}.`, 400, null, true);
        // Còn số liệu không nguồn (văn mới, văn sửa, hay hàng thông số bị bỏ) → luôn ẩn văn chờ duyệt, không để lọt ra khách.
        if (soLieu.length) data.canDuyetVan = true;
        return data;
      },
    ],
  },
};
