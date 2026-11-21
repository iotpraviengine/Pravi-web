import type { Access, FieldAccess, PayloadRequest, Where } from "payload";

/**
 * Hàm quyền dùng chung — theo ma trận duy nhất ở specs/001-web-skv-giai-doan-2/contracts/quyen-quan-tri.md (T011).
 * Áp như nhau ở giao diện quản trị, REST/GraphQL và Local API (truy vấn công khai không dùng overrideAccess).
 */
type CoVaiTro = { vaiTro?: string | null };

export const laQuanTri = (req: PayloadRequest) => (req.user as CoVaiTro | null)?.vaiTro === "quan-tri";
export const laBienTap = (req: PayloadRequest) => (req.user as CoVaiTro | null)?.vaiTro === "bien-tap";
export const daDangNhap = (req: PayloadRequest) => Boolean(req.user);
/** Tài khoản AI (21/11): đăng nhập bằng khóa API, chỉ soạn nháp — giới hạn chi tiết ở src/hooks/gioiHanAi.ts. */
export const laAiBienTap = (req: PayloadRequest) => (req.user as CoVaiTro | null)?.vaiTro === "ai-bien-tap";

/** Chỉ quản trị viên. */
export const quanTri: Access = ({ req }) => laQuanTri(req);

/** Quản trị viên hoặc biên tập viên (KHÔNG gồm AI biên tập). */
export const nhanVien: Access = ({ req }) => laQuanTri(req) || laBienTap(req);

/** Soạn nội dung: nhân viên + AI biên tập (AI bị giới hạn chỉ nháp bởi hook gioiHanAi). Dùng cho tạo/sửa sản phẩm, nhóm, bài. */
export const soanThao: Access = ({ req }) => laQuanTri(req) || laBienTap(req) || laAiBienTap(req);

/**
 * Đọc nội dung có bản nháp: nhân viên đọc cả nháp và thùng rác; khách chỉ đọc bản ĐÃ XUẤT BẢN và KHÔNG nằm trong thùng
 * rác (sửa SKV-02: Payload bỏ bộ lọc thùng rác khi có ?trash=true, nên ACL phải tự lọc deletedAt).
 */
export const docDaXuatBan: Access = ({ req }) => {
  if (daDangNhap(req)) return true;
  const dieuKien: Where = { and: [{ _status: { equals: "published" } }, { deletedAt: { exists: false } }] };
  return dieuKien;
};

/** Đọc công khai cho bộ có thùng rác nhưng không có bản nháp (media, tài liệu…): khách không thấy thùng rác. */
export const congKhaiTruThungRac: Access = ({ req }) => {
  if (daDangNhap(req)) return true;
  return { deletedAt: { exists: false } };
};

/** Ai cũng đọc được (bộ không có thùng rác). */
export const congKhai: Access = () => true;

/** Không ai qua API (chỉ hệ thống ghi bằng Local API với overrideAccess). */
export const chiHeThong: Access = () => false;

/** Trường chỉ quản trị viên sửa được. */
export const truongQuanTri: FieldAccess = ({ req }) => laQuanTri(req);
