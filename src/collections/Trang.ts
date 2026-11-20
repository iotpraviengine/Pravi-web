import type { CollectionConfig, Field, FieldHook } from "payload";

import { docDaXuatBan, nhanVien } from "../access/quyen";
import { ghiNguoiSuaBo, truongNguoiSua } from "../fields/nguoiSua";
import { truongDungChung } from "../fields/truongDungChung";
import { truongHoiDap } from "../fields/xacMinh";
import { PHIEN_BAN_CO_URL, vongDoiUrl, xemTruoc } from "../hooks/vongDoiUrl";
import { lamSachHtml } from "../lib/lamSachHtml";

/**
 * Trang thường (T062). data-model.md: Trang.slugDayDu, Trang.wpId, Trang.dichKhiGo, Trang.deNghiGo.
 * `slugDayDu` của data-model chính là trường `slug` dùng chung: với trang con nhiều tầng, slug ghi ĐỦ đường dẫn, ví dụ
 * `ve-skv-lighting/tuyen-dung` — đó là khóa trong bảng Đường dẫn (một trường, không lưu hai nơi để khỏi lệch).
 */
const lamSach: FieldHook = ({ value }) => (typeof value === "string" ? lamSachHtml(value).html : value);
const vd = vongDoiUrl("trang", "trang");

const truong: Field[] = truongDungChung.map((f) =>
  "name" in f && f.name === "slug"
    ? ({
        ...f,
        label: "Đường dẫn đầy đủ",
        admin: {
          ...f.admin,
          description: "Trang con ghi đủ đường dẫn, ví dụ ve-skv-lighting/tuyen-dung. Chữ thường không dấu, số, gạch ngang; tầng ngăn bằng /.",
        },
      } as Field)
    : f,
);

export const Trang: CollectionConfig = {
  slug: "trang",
  labels: { singular: "Trang", plural: "Trang" },
  admin: { useAsTitle: "tieuDe", group: "Nội dung", defaultColumns: ["tieuDe", "slug", "_status"], preview: xemTruoc("trang") },
  access: { read: docDaXuatBan, create: nhanVien, update: nhanVien, delete: nhanVien },
  versions: PHIEN_BAN_CO_URL,
  trash: true,
  fields: [
    { name: "tieuDe", label: "Tiêu đề", type: "text", required: true },
    { name: "noiDung", label: "Nội dung (HTML)", type: "textarea", maxLength: 500_000, admin: { rows: 18 }, hooks: { beforeChange: [lamSach] } },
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
    ...truong,
    truongHoiDap,
  ],
  hooks: { ...vd, beforeChange: [...vd.beforeChange, ghiNguoiSuaBo] },
};
