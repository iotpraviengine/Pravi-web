import path from "node:path";
import { fileURLToPath } from "node:url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { vi } from "@payloadcms/translations/languages/vi";
import { buildConfig } from "payload";
import sharp from "sharp";

import { CongThu } from "./collections/_CongThu";
import { ChuyenHuong } from "./collections/ChuyenHuong";
import { DuongDan } from "./collections/DuongDan";
import { Media } from "./collections/Media";
import { NguoiDung } from "./collections/NguoiDung";
import { NhatKy } from "./collections/NhatKy";
import { PhienBanUrl } from "./collections/PhienBanUrl";
import { BaiViet } from "./collections/BaiViet";
import { ChuyenMuc } from "./collections/ChuyenMuc";
import { CongTrinh } from "./collections/CongTrinh";
import { NhomSanPham } from "./collections/NhomSanPham";
import { Trang } from "./collections/Trang";
import { SanPham } from "./collections/SanPham";
import { TaiLieu } from "./collections/TaiLieu";
import { ThuongHieu } from "./collections/ThuongHieu";
import { YeuCauBaoGia } from "./collections/YeuCauBaoGia";
import { DemGui } from "./collections/DemGui";
import { CauHinh } from "./globals/CauHinh";
import { DieuHuong } from "./globals/DieuHuong";
import { diemXoaVinhVien } from "./endpoints/xoaVinhVien";
import { GioiThieuSKV } from "./globals/GioiThieuSKV";
import { LienHe } from "./globals/LienHe";
import { TrangChu } from "./globals/TrangChu";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

/**
 * Cấu hình Payload. Các bộ sưu tập nội dung được thêm ở Phase 3–7.
 * Production dùng migration (src/migrations), không tự đẩy schema — research 9.
 */
export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SITE_URL,
  secret: process.env.PAYLOAD_SECRET ?? "",
  admin: {
    user: NguoiDung.slug,
    meta: { titleSuffix: " — Quản trị SKV" },
    // Bài đo Fable V11: ngày kiểu Việt Nam (20/11/2026 22:27) thay vì "tháng 11 20 2026, 10:27 PM".
    dateFormat: "dd/MM/yyyy HH:mm",
    importMap: { baseDir: path.resolve(dirname) },
    // T072: danh sách "Đề nghị gỡ đang chờ" đầu bảng điều khiển.
    components: { beforeDashboard: ["/components/admin/DuyetGo#DuyetGo"] },
  },
  i18n: {
    supportedLanguages: { vi },
    fallbackLanguage: "vi",
    // Bài đo Fable V11: "Xuất bản tài liệu" / "Ẩn tài liệu" dễ lẫn với mục Tài liệu (PDF).
    translations: {
      vi: {
        version: { publishChanges: "Xuất bản", unpublish: "Ngừng xuất bản", unpublishing: "Đang ngừng xuất bản..." },
        error: { unPublishingDocument: "Lỗi - Chưa ngừng xuất bản được, thử lại." },
        // Fable F-10, F-11: nhãn kỹ thuật và câu báo trống khó hiểu.
        fields: { toggleBlock: "Thu gọn / mở" },
        general: { noResultsDescription: "Không thấy mục nào. Thử gõ tên hoặc mã khác, hoặc bỏ bớt bộ lọc." },
      },
    },
  },
  collections: [SanPham, NhomSanPham, ThuongHieu, TaiLieu, BaiViet, ChuyenMuc, Trang, CongTrinh, YeuCauBaoGia, DemGui, Media, DuongDan, ChuyenHuong, NguoiDung, NhatKy, CongThu],
  globals: [TrangChu, LienHe, GioiThieuSKV, DieuHuong, CauHinh, PhienBanUrl],
  // T073: xóa vĩnh viễn có xác nhận hai bước, kiểm tham chiếu, nhật ký.
  endpoints: [diemXoaVinhVien],
  editor: lexicalEditor(),
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL ?? "" },
    migrationDir: path.resolve(dirname, "migrations"),
    // Không tự đẩy schema; mọi thay đổi đi qua `payload migrate:create` rồi `payload migrate`.
    push: false,
  }),
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
  sharp,
});
