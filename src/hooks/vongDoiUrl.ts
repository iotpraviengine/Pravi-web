import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, CollectionBeforeDeleteHook, CollectionAfterDeleteHook, CollectionSlug } from "payload";

import { laQuanTri } from "../access/quyen";
import { ghiNhatKy } from "../collections/NhatKy";
import { duyetGo, LoiUrl, xuatBan, type LoaiTrang } from "../lib/vongDoiUrl";
import { khoPayload } from "./khoPayload";

/**
 * Gắn vòng đời URL vào một bộ nội dung (T019). Cách làm: sau mỗi thay đổi, đọc TRẠNG THÁI CHÍNH của tài liệu (bản đã
 * xuất bản, không phải bản nháp) rồi so với bảng Đường dẫn — nên lưu nháp không làm gì; xuất bản, đổi slug, ngừng xuất
 * bản, đưa vào thùng rác, khôi phục đều được xử lý thống nhất. Mọi thứ chạy trong giao dịch của thao tác (truyền req);
 * lỗi ở đây làm thao tác quay lại toàn bộ.
 */
export function vongDoiUrl(loai: LoaiTrang, collection: CollectionSlug) {
  const beforeChange: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
    // Ghi người/thời điểm đề nghị gỡ khi lý do vừa được điền.
    const lyDoMoi = data?.deNghiGo?.lyDo;
    if (lyDoMoi && lyDoMoi !== originalDoc?.deNghiGo?.lyDo) {
      data.deNghiGo = { ...data.deNghiGo, nguoiDeNghi: req.user?.id ?? null, thoiDiem: new Date().toISOString() };
      req.context.vuaDeNghiGo = true;
    }
    return data;
  };

  const afterChange: CollectionAfterChangeHook = async ({ doc, req }) => {
    if (req.context?.boQuaVongDoiUrl) return doc;
    const payload = req.payload;
    const kho = khoPayload(payload, req);
    // Trạng thái chính (đã xuất bản) của tài liệu, kể cả khi nó đang trong thùng rác.
    const chinh = (await payload.findByID({ collection, id: doc.id, draft: false, trash: true, depth: 0, overrideAccess: true, req })) as unknown as Record<string, unknown>;
    const dangSong = chinh?._status !== "draft" && !chinh?.deletedAt;
    const banGhi = await kho.timDuongDanTheoTro(loai, doc.id);

    try {
      if (dangSong && !banGhi) {
        await xuatBan(kho, String(chinh.slug), loai, doc.id);
      } else if (dangSong && banGhi && banGhi.slug !== String(chinh.slug).toLowerCase()) {
        const slugCu = banGhi.slug;
        await xuatBan(kho, String(chinh.slug), loai, doc.id); // xuatBan → doiSlug khi đã có bản ghi
        await ghiNhatKy(payload, req, "doi-slug", `${loai}:${doc.id}`, { tu: slugCu, den: chinh.slug });
      } else if (!dangSong && banGhi) {
        if (!laQuanTri(req)) throw new LoiUrl("Biên tập viên chỉ được đề nghị gỡ trang đã xuất bản; quản trị viên duyệt và chọn trang đích.");
        await duyetGo(kho, loai, doc.id, chinh.dichKhiGo as string | undefined);
        await ghiNhatKy(payload, req, "duyet-go", `${loai}:${doc.id}`, { slug: banGhi.slug, dich: chinh.dichKhiGo });
      }
    } catch (e) {
      if (e instanceof LoiUrl) throw new Error(e.message); // hiện thông báo cho người sửa, thao tác bị quay lại
      throw e;
    }

    if (req.context?.vuaDeNghiGo) await ghiNhatKy(payload, req, "de-nghi-go", `${loai}:${doc.id}`, { lyDo: doc.deNghiGo?.lyDo });
    return doc;
  };

  const beforeDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
    // Xóa vĩnh viễn: chỉ quản trị viên, và chỉ khi trang không còn URL sống (phải gỡ trước để có 301).
    if (!laQuanTri(req)) throw new Error("Chỉ quản trị viên được xóa vĩnh viễn.");
    const banGhi = await khoPayload(req.payload, req).timDuongDanTheoTro(loai, id);
    if (banGhi) throw new Error(`Trang đang có đường dẫn /${banGhi.slug}/. Hãy gỡ (chọn trang đích 301) trước khi xóa vĩnh viễn.`);
  };

  const afterDelete: CollectionAfterDeleteHook = async ({ id, doc, req }) => {
    await ghiNhatKy(req.payload, req, "xoa-vinh-vien", `${loai}:${id}`, { slug: doc?.slug });
  };

  return { beforeChange: [beforeChange], afterChange: [afterChange], beforeDelete: [beforeDelete], afterDelete: [afterDelete] };
}
