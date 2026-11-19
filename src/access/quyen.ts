import type { Access, FieldAccess, PayloadRequest } from "payload";

/**
 * Hàm quyền dùng chung — theo ma trận duy nhất ở specs/001-web-skv-giai-doan-2/contracts/quyen-quan-tri.md (T011).
 * Áp như nhau ở giao diện quản trị, REST/GraphQL và Local API (truy vấn công khai không dùng overrideAccess).
 */
type CoVaiTro = { vaiTro?: string | null };

export const laQuanTri = (req: PayloadRequest) => (req.user as CoVaiTro | null)?.vaiTro === "quan-tri";
export const laBienTap = (req: PayloadRequest) => (req.user as CoVaiTro | null)?.vaiTro === "bien-tap";
export const daDangNhap = (req: PayloadRequest) => Boolean(req.user);

/** Chỉ quản trị viên. */
export const quanTri: Access = ({ req }) => laQuanTri(req);

/** Quản trị viên hoặc biên tập viên. */
export const nhanVien: Access = ({ req }) => laQuanTri(req) || laBienTap(req);

/**
 * Đọc nội dung: nhân viên đọc cả bản nháp; khách chỉ đọc bản đã xuất bản (và không đọc thứ trong thùng rác).
 * Dùng cho các bộ có bản nháp (versions.drafts).
 */
export const docDaXuatBan: Access = ({ req }) => {
  if (daDangNhap(req)) return true;
  return { _status: { equals: "published" } };
};

/** Ai cũng đọc được (bộ không có bản nháp, ví dụ thương hiệu, tài liệu, media). */
export const congKhai: Access = () => true;

/** Không ai qua API (chỉ hệ thống ghi bằng Local API với overrideAccess). */
export const chiHeThong: Access = () => false;

/** Trường chỉ quản trị viên sửa được. */
export const truongQuanTri: FieldAccess = ({ req }) => laQuanTri(req);
