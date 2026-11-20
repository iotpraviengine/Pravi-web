/**
 * T110–T112 (sườn web SKV mới, "Vòng đời một nội dung"): chưa xác minh thì không hiện; sửa phần đã xác minh thì phải
 * xác minh lại. Sales, kỹ thuật, đầu mối hãng KHÔNG cần tài khoản: họ xác nhận, biên tập viên ghi lại tên, ngày, căn cứ.
 * Các trường ở đây đang theo ĐỀ XUẤT của sườn (chờ sếp chốt 21/11) — đổi quy tắc thì sửa tại tệp này.
 */
import type { CollectionBeforeChangeHook, Field, FieldHook } from "payload";

const VAI_TRO_XAC_MINH = [
  { label: "Sales", value: "sales" },
  { label: "Kỹ thuật", value: "ky-thuat" },
  { label: "Đầu mối hãng", value: "dau-moi-hang" },
  { label: "Khác", value: "khac" },
];

/** Nhóm "Xác minh" ở thanh bên: ai xác nhận, vai trò, ngày, căn cứ. `phamVi` nói rõ cái gì cần xác minh. */
export const truongXacMinh = (phamVi: string): Field => ({
  name: "xacMinh",
  label: "Xác minh",
  type: "group",
  admin: { position: "sidebar", description: `Ghi khi ${phamVi} đã được xác nhận. Sửa lại phần đó thì ngày xác minh tự xóa — cần xác minh lại.` },
  access: { read: ({ req }) => Boolean(req.user) },
  fields: [
    { name: "nguoi", label: "Người xác nhận (họ tên)", type: "text" },
    { name: "vaiTro", label: "Vai trò", type: "select", options: VAI_TRO_XAC_MINH },
    { name: "ngay", label: "Ngày xác minh", type: "date", admin: { date: { pickerAppearance: "dayOnly", displayFormat: "dd/MM/yyyy" } } },
    { name: "canCu", label: "Căn cứ (tài liệu, tin nhắn, cuộc gọi…)", type: "text" },
  ],
});

type CoXacMinh = { xacMinh?: { nguoi?: string | null; ngay?: string | null } | null };
export const daXacMinh = (d: CoXacMinh | null | undefined) => Boolean(d?.xacMinh?.ngay && d.xacMinh.nguoi);

const bang = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const idCua = (v: unknown) => (v && typeof v === "object" && "id" in v ? (v as { id: unknown }).id : v);
const chuanQuanHe = (v: unknown) => (Array.isArray(v) ? v.map(idCua) : idCua(v));

/**
 * Sửa một trong `truong` (phần đã xác minh) mà không ghi lại xác minh trong cùng lần lưu → xóa ngày xác minh (chờ xác minh
 * lại). Ghi đủ người + ngày mới cùng lần sửa thì giữ. Bộ nhập WordPress không chạm vào (context.nhapWordPress).
 */
export const xacMinhLaiKhiSua =
  (truong: string[]): CollectionBeforeChangeHook =>
  ({ data, originalDoc, req }) => {
    if (!originalDoc || req.context?.nhapWordPress) return data;
    const cu = (originalDoc as CoXacMinh).xacMinh;
    if (!cu?.ngay) return data;
    const doi = truong.some((k) => k in data && !bang(chuanQuanHe(data[k]), chuanQuanHe((originalDoc as Record<string, unknown>)[k])));
    const moi = (data as CoXacMinh).xacMinh;
    const ghiLai = moi?.ngay && moi.ngay !== cu.ngay;
    if (doi && !ghiLai) data.xacMinh = { ...(moi ?? cu), ngay: null };
    return data;
  };

/* ---------------- Hỏi đáp (FAQ) đã xác minh — T111 ---------------- */

export type CauHoi = { id?: string; hoi: string; dap: string; daXacMinh?: boolean | null; nguoiXacMinh?: string | null; ngayXacMinh?: string | null };

/** Câu được hiện cho khách: đã đánh dấu xác minh, có người và ngày. */
export const cauHoiCongKhai = (ds: CauHoi[] | null | undefined): CauHoi[] => (ds ?? []).filter((c) => c.daXacMinh && c.nguoiXacMinh && c.ngayXacMinh && c.hoi?.trim() && c.dap?.trim());

/** Khách (REST/GraphQL công khai) chỉ đọc được câu đã xác minh. */
const chiCauDaXacMinh: FieldHook = (a) => (!a.req.user && !a.overrideAccess ? cauHoiCongKhai(a.value as CauHoi[]) : a.value);

/** Sửa câu hỏi hoặc câu trả lời của một câu đã xác minh → bỏ dấu xác minh của câu đó (trừ khi ghi ngày mới cùng lúc). */
const boXacMinhKhiSuaCau: FieldHook = ({ value, originalDoc }) => {
  const cu = new Map(((originalDoc as { hoiDap?: CauHoi[] } | undefined)?.hoiDap ?? []).map((c) => [c.id, c]));
  return ((value as CauHoi[] | null) ?? []).map((c) => {
    const o = c.id ? cu.get(c.id) : undefined;
    if (!o?.daXacMinh || !c.daXacMinh) return c;
    const doi = c.hoi !== o.hoi || c.dap !== o.dap;
    return doi && c.ngayXacMinh === o.ngayXacMinh ? { ...c, daXacMinh: false, ngayXacMinh: null } : c;
  });
};

export const truongHoiDap: Field = {
  name: "hoiDap",
  label: "Hỏi đáp (FAQ)",
  type: "array",
  labels: { singular: "Câu hỏi", plural: "Câu hỏi" },
  admin: {
    description:
      "Câu khách hay hỏi thật (điện thoại, Zalo). Chỉ câu đã đánh dấu xác minh (có người và ngày) mới hiện trên web và trong dữ liệu cho Google. Sales duyệt câu thương mại, kỹ thuật duyệt câu kỹ thuật.",
    initCollapsed: true,
  },
  hooks: { afterRead: [chiCauDaXacMinh], beforeChange: [boXacMinhKhiSuaCau] },
  fields: [
    { name: "hoi", label: "Câu hỏi", type: "text", required: true },
    { name: "dap", label: "Câu trả lời", type: "textarea", required: true },
    {
      type: "row",
      fields: [
        { name: "daXacMinh", label: "Đã xác minh", type: "checkbox", defaultValue: false },
        { name: "nguoiXacMinh", label: "Người xác minh", type: "text" },
        { name: "ngayXacMinh", label: "Ngày xác minh", type: "date", admin: { date: { pickerAppearance: "dayOnly", displayFormat: "dd/MM/yyyy" } } },
      ],
    },
  ],
};

/* ---------------- Hồ sơ phân phối của hãng — T112 ---------------- */

export const TRANG_THAI_PHAN_PHOI = [
  { label: "Chưa xác minh", value: "chua-xac-minh" },
  { label: "Đang chờ giấy", value: "dang-cho" },
  { label: "Phân phối chính thức (có giấy)", value: "co-giay" },
  { label: "Chỉ bán lại", value: "ban-lai" },
] as const;

export const truongHoSoPhanPhoi: Field = {
  name: "hoSoPhanPhoi",
  label: "Hồ sơ phân phối",
  type: "group",
  // Hồ sơ nội bộ (giấy chưa duyệt, đơn vị cấp…): khách không đọc qua REST/GraphQL; trang công khai đọc bằng overrideAccess và
  // chỉ hiện khi phanPhoiHien() (Codex P6-01).
  access: { read: ({ req }) => Boolean(req.user) },
  admin: { description: "Chỉ hiện nhãn phân phối chính thức và ảnh giấy khi trạng thái là \"có giấy\" và đã xác minh (đầu mối hãng)." },
  fields: [
    { name: "trangThai", label: "Trạng thái", type: "select", defaultValue: "chua-xac-minh", options: TRANG_THAI_PHAN_PHOI.map((x) => ({ ...x })) },
    { name: "donViCap", label: "Đơn vị cấp giấy", type: "text" },
    { name: "phamVi", label: "Phạm vi (toàn hãng / dòng sản phẩm / khu vực)", type: "text" },
    {
      type: "row",
      fields: [
        { name: "hieuLucTu", label: "Hiệu lực từ", type: "date", admin: { date: { pickerAppearance: "dayOnly", displayFormat: "dd/MM/yyyy" } } },
        { name: "hieuLucDen", label: "Hiệu lực đến", type: "date", admin: { date: { pickerAppearance: "dayOnly", displayFormat: "dd/MM/yyyy" } } },
      ],
    },
    { name: "anhGiay", label: "Ảnh bản gốc giấy chứng nhận", type: "upload", relationTo: "media", hasMany: true },
  ],
};

/** Giấy còn hiệu lực và đã xác minh → được hiện nhãn "phân phối chính thức". */
export function phanPhoiHien(h: { hoSoPhanPhoi?: { trangThai?: string | null; hieuLucTu?: string | null; hieuLucDen?: string | null } | null } & CoXacMinh, homNay = new Date()): boolean {
  const p = h.hoSoPhanPhoi;
  if (p?.trangThai !== "co-giay" || !daXacMinh(h)) return false;
  const ngay = homNay.toISOString().slice(0, 10);
  if (p.hieuLucTu && p.hieuLucTu.slice(0, 10) > ngay) return false;
  return !p.hieuLucDen || p.hieuLucDen.slice(0, 10) >= ngay;
}

/** Phần công trình cần kỹ thuật/đầu mối dự án xác nhận (cấu hình thực tế, model đã lắp): chưa xác minh thì khách không thấy. */
export const TRUONG_CONG_TRINH_CAN_XAC_MINH = ["sanPhamDaDung", "dienTich", "buocDiemAnh"] as const;
export function anCongTrinhChuaXacMinh<T extends Record<string, unknown>>(doc: T): T {
  if (daXacMinh(doc as CoXacMinh)) return doc;
  const ra: Record<string, unknown> = { ...doc };
  for (const t of TRUONG_CONG_TRINH_CAN_XAC_MINH) if (t in ra) ra[t] = null;
  return ra as T;
}
