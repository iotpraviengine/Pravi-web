import { APIError, Forbidden } from "payload";
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionSlug,
} from "payload";

import { laQuanTri } from "../access/quyen";
import { ghiNhatKy } from "../collections/NhatKy";
import { duyetGo, LoiUrl, xuatBan, type LoaiTrang } from "../lib/vongDoiUrl";
import { khoaUrl } from "./giaoDichUrl";
import { khoPayload } from "./khoPayload";

/**
 * Gắn vòng đời URL vào một bộ nội dung (T019). Sau mỗi thay đổi, đọc TRẠNG THÁI CHÍNH của tài liệu (bản đã xuất bản,
 * không phải bản nháp) rồi so với bảng Đường dẫn — lưu nháp không làm gì; xuất bản, đổi slug, ngừng xuất bản, đưa vào
 * thùng rác, khôi phục đều xử lý thống nhất. Chạy trong giao dịch của thao tác, có khóa URL toàn cục (giaoDichUrl.ts).
 *
 * Quyền chuyển trạng thái (sửa sau rà soát Codex 19/11, SKV-03/04):
 * - Gỡ (thùng rác / ngừng xuất bản) bản đã xuất bản: chỉ quản trị viên, có trang đích.
 * - Khôi phục từ thùng rác: quản trị viên; biên tập viên chỉ khôi phục bản CHÍNH HỌ đưa vào và CHƯA TỪNG xuất bản.
 * - Xóa vĩnh viễn: chỉ quản trị viên, chỉ bản đã nằm trong thùng rác, và không còn URL sống.
 */
const boiLoi = (e: unknown): never => {
  if (e instanceof LoiUrl) throw new APIError(e.message, 400, null, true); // hiện cho người sửa; thao tác quay lại toàn bộ
  throw e;
};

export function vongDoiUrl(loai: LoaiTrang, collection: CollectionSlug) {
  const beforeChange: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
    const quanTri = laQuanTri(req);
    const vaoThungRac = Boolean(data?.deletedAt) && !originalDoc?.deletedAt;
    const raKhoiThungRac = data?.deletedAt === null && Boolean(originalDoc?.deletedAt);

    // Hai trường hệ thống: bỏ mọi giá trị người dùng gửi lên, chỉ hook này đặt.
    data.tungXuatBan = Boolean(originalDoc?.tungXuatBan);
    data.nguoiDuaVaoThungRac = originalDoc?.nguoiDuaVaoThungRac ?? null;
    if (vaoThungRac) data.nguoiDuaVaoThungRac = req.user?.id ?? null;
    if (raKhoiThungRac && !quanTri) {
      const cuaMinh = String(originalDoc?.nguoiDuaVaoThungRac ?? "") === String(req.user?.id ?? "-");
      if (!cuaMinh || originalDoc?.tungXuatBan) throw new APIError("Chỉ quản trị viên được khôi phục trang này.", 403, null, true);
    }
    if (data?._status === "published" && !data?.deletedAt) data.tungXuatBan = true;

    // Ghi người/thời điểm đề nghị gỡ khi lý do vừa được điền.
    const lyDoMoi = data?.deNghiGo?.lyDo;
    if (lyDoMoi && lyDoMoi !== originalDoc?.deNghiGo?.lyDo) {
      data.deNghiGo = { ...data.deNghiGo, nguoiDeNghi: req.user?.id ?? null, thoiDiem: new Date().toISOString() };
      req.context.vuaDeNghiGo = true;
    }
    return data;
  };

  const afterChange: CollectionAfterChangeHook = async ({ doc, req }) => {
    const payload = req.payload;
    try {
      await khoaUrl(req); // trước mọi lần đọc để quyết định
      const kho = khoPayload(payload, req);
      const chinh = (await payload.findByID({ collection, id: doc.id, draft: false, trash: true, depth: 0, overrideAccess: true, req })) as unknown as Record<string, unknown>;
      const dangSong = chinh?._status !== "draft" && !chinh?.deletedAt;
      const banGhi = await kho.timDuongDanTheoTro(loai, doc.id);
      const kyTuCu = Boolean(req.context?.nhapWordPress);

      if (dangSong && !banGhi) {
        await xuatBan(kho, String(chinh.slug), loai, doc.id, kyTuCu);
      } else if (dangSong && banGhi && banGhi.slug !== String(chinh.slug).normalize("NFC").toLowerCase()) {
        const slugCu = banGhi.slug;
        await xuatBan(kho, String(chinh.slug), loai, doc.id, kyTuCu); // đã có bản ghi → đổi slug
        await ghiNhatKy(payload, req, "doi-slug", `${loai}:${doc.id}`, { tu: slugCu, den: chinh.slug });
      } else if (!dangSong && banGhi) {
        if (!laQuanTri(req)) throw new APIError("Biên tập viên chỉ được đề nghị gỡ trang đã xuất bản; quản trị viên duyệt và chọn trang đích.", 403, null, true);
        await duyetGo(kho, loai, doc.id, chinh.dichKhiGo as string | undefined);
        await ghiNhatKy(payload, req, "duyet-go", `${loai}:${doc.id}`, { slug: banGhi.slug, dich: chinh.dichKhiGo });
      }
    } catch (e) {
      boiLoi(e);
    }
    if (req.context?.vuaDeNghiGo) await ghiNhatKy(payload, req, "de-nghi-go", `${loai}:${doc.id}`, { lyDo: doc.deNghiGo?.lyDo });
    return doc;
  };

  const beforeDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
    if (!laQuanTri(req)) throw new Forbidden(req.t);
    await khoaUrl(req);
    const ban = (await req.payload.findByID({ collection, id, trash: true, depth: 0, overrideAccess: true, req })) as unknown as Record<string, unknown>;
    if (!ban?.deletedAt) throw new APIError("Chỉ xóa vĩnh viễn được bản đã nằm trong thùng rác.", 400, null, true);
    const banGhi = await khoPayload(req.payload, req).timDuongDanTheoTro(loai, id);
    if (banGhi) throw new APIError(`Trang đang có đường dẫn /${banGhi.slug}/. Hãy gỡ (chọn trang đích 301) trước khi xóa vĩnh viễn.`, 400, null, true);
    // Kiểm tài liệu khác còn tham chiếu: bật khi bộ sưu tập có quan hệ đầu tiên (Phase 3) — điều kiện trước khi cho xóa vĩnh viễn ở bộ đó.
  };

  const afterDelete: CollectionAfterDeleteHook = async ({ id, doc, req }) => {
    await ghiNhatKy(req.payload, req, "xoa-vinh-vien", `${loai}:${id}`, { slug: doc?.slug });
  };

  return { beforeChange: [beforeChange], afterChange: [afterChange], beforeDelete: [beforeDelete], afterDelete: [afterDelete] };
}
