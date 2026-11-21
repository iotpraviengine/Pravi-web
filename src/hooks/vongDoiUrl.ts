import { APIError, Forbidden } from "payload";
import type {
  CollectionBeforeOperationHook,
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionSlug,
} from "payload";

import { laQuanTri } from "../access/quyen";
import { ghiNhatKy } from "../collections/NhatKy";
import { duyetGo, goHan, LoiUrl, xuatBan, type LoaiTrang } from "../lib/vongDoiUrl";
import { khoaUrl } from "./giaoDichUrl";
import { khoPayload } from "./khoPayload";
import { lamMoi, tag } from "../lib/revalidate";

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

/** Thao tác ghi: lấy khóa URL ngay đầu (sau khi Payload mở giao dịch, trước mọi lần đọc/ghi hàng) — Codex lượt 3, mục 1. */
const THAO_TAC_GHI = new Set(["create", "update", "updateByID", "delete", "deleteByID", "restoreVersion"]);
export const khoaSomKhiGhi: CollectionBeforeOperationHook = async ({ operation, req, args }) => {
  if (THAO_TAC_GHI.has(operation)) await khoaUrl(req);
  return args;
};

/** Trang này từng được xuất bản chưa — đọc từ lịch sử phiên bản (dữ liệu bền), không tin cờ (Codex lượt 3, mục 2). */
async function tungXuatBanThat(req: Parameters<CollectionBeforeChangeHook>[0]["req"], collection: CollectionSlug, id: string | number) {
  const v = await req.payload.findVersions({
    collection,
    where: { and: [{ parent: { equals: id } }, { "version._status": { equals: "published" } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return v.totalDocs > 0;
}

/**
 * `coTrangRieng`: bộ chỉ có trang riêng với một số tài liệu (vd công trình không gắn bài dự án — data-model CongTrinh).
 * Tài liệu không có trang riêng thì không có bản ghi Đường dẫn; nếu từng có (thêm bài sau khi đã xuất bản) thì coi như gỡ.
 */
/**
 * Cấu hình phiên bản cho MỌI bộ có đường dẫn công khai (Codex P5-01): proxy phân giải URL bằng bản `published` trong lịch
 * sử phiên bản, nên lịch sử KHÔNG được dọn (maxPerDoc: 0 = không giới hạn) — nếu không, nhiều lần lưu nháp có thể đẩy bản đã
 * xuất bản cuối cùng ra khỏi lịch sử và URL đang sống trả 404. Bộ nhập không tạo phiên bản khi dữ liệu không đổi (P5-05).
 */
export const PHIEN_BAN_CO_URL = { drafts: true, maxPerDoc: 0 } as const;

/**
 * T075 — nút "Xem trước" trong trang quản trị: mở bản NHÁP mới nhất qua tuyến cố định /xem-truoc/ (chỉ người đăng nhập xem
 * được, noindex, không đệm). Không dùng URL công khai: URL công khai luôn là bản đã xuất bản.
 */
export const xemTruoc =
  (bo: string) =>
  (doc: Record<string, unknown>): string =>
    `/xem-truoc/?bo=${bo}&id=${encodeURIComponent(String(doc.id ?? ""))}`;

export type TuyChonVongDoi = { coTrangRieng?: (doc: Record<string, unknown>) => boolean };

export function vongDoiUrl(loai: LoaiTrang, collection: CollectionSlug, tc: TuyChonVongDoi = {}) {
  const beforeChange: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
    const quanTri = laQuanTri(req);
    const vaoThungRac = Boolean(data?.deletedAt) && !originalDoc?.deletedAt;
    const raKhoiThungRac = data?.deletedAt === null && Boolean(originalDoc?.deletedAt);

    // Hai trường hệ thống: bỏ mọi giá trị người dùng gửi lên, chỉ hook này đặt.
    data.tungXuatBan = Boolean(originalDoc?.tungXuatBan);
    data.nguoiDuaVaoThungRac = originalDoc?.nguoiDuaVaoThungRac ?? null;
    if (vaoThungRac) data.nguoiDuaVaoThungRac = req.user?.id ?? null;
    if (raKhoiThungRac && !quanTri) {
      const cuaMinh = String(originalDoc?.nguoiDuaVaoThungRac ?? "") === String(req.user?.id ?? "-");
      const tungXuatBan = Boolean(originalDoc?.tungXuatBan) || (originalDoc?.id ? await tungXuatBanThat(req, collection, originalDoc.id) : false);
      if (!cuaMinh || tungXuatBan) throw new APIError("Chỉ quản trị viên được khôi phục trang này.", 403, null, true);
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
      const dangSong = chinh?._status !== "draft" && !chinh?.deletedAt && (tc.coTrangRieng ? tc.coTrangRieng(chinh) : true);
      const banGhi = await kho.timDuongDanTheoTro(loai, doc.id);
      // Slug cũ có ký tự đặc biệt được giữ khi đúng là slug WordPress đã lưu của chính tài liệu (slugCu, dữ liệu bền).
      const kyTuCu = Boolean(req.context?.nhapWordPress) || (Boolean(chinh.slugCu) && String(chinh.slug) === String(chinh.slugCu));

      if (dangSong && !banGhi) {
        await xuatBan(kho, String(chinh.slug), loai, doc.id, kyTuCu);
      } else if (dangSong && banGhi && banGhi.slug !== String(chinh.slug).normalize("NFC").toLowerCase()) {
        const slugCu = banGhi.slug;
        await xuatBan(kho, String(chinh.slug), loai, doc.id, kyTuCu); // đã có bản ghi → đổi slug
        await ghiNhatKy(payload, req, "doi-slug", `${loai}:${doc.id}`, { tu: slugCu, den: chinh.slug });
      } else if (!dangSong && banGhi) {
        if (!laQuanTri(req)) throw new APIError("Biên tập viên chỉ được đề nghị gỡ trang đã xuất bản; quản trị viên duyệt và chọn trang đích.", 403, null, true);
        // Cách gỡ do quản trị viên chọn: gộp (301 tới dichKhiGo) hoặc gỡ hẳn (410) khi không có trang tương đương.
        if (chinh.cachGo === "go-han") await goHan(kho, loai, doc.id);
        else await duyetGo(kho, loai, doc.id, chinh.dichKhiGo as string | undefined);
        await ghiNhatKy(payload, req, "duyet-go", `${loai}:${doc.id}`, { slug: banGhi.slug, cach: chinh.cachGo ?? "gop", dich: chinh.cachGo === "go-han" ? null : chinh.dichKhiGo });
      }
    } catch (e) {
      boiLoi(e);
    }
    if (req.context?.vuaDeNghiGo) await ghiNhatKy(payload, req, "de-nghi-go", `${loai}:${doc.id}`, { lyDo: doc.deNghiGo?.lyDo });
    lamMoi(tag.timKiem); // T080: chỉ mục tìm kiếm làm mới sau khi giao dịch commit (xuất bản, đổi slug, gỡ, thùng rác, khôi phục)
    return doc;
  };

  const beforeDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
    if (!laQuanTri(req)) throw new Forbidden(req.t);
    // T073: xóa vĩnh viễn chỉ qua POST /api/xoa-vinh-vien (xác nhận hai bước, kiểm tham chiếu, nhật ký — src/lib/xoaVinhVien.ts)
    // hoặc script tin cậy; nút xóa có sẵn của Payload và DELETE REST thẳng bị chặn ở đây.
    if (!req.context?.choPhepXoaVinhVien)
      throw new APIError('Xóa vĩnh viễn dùng nút "Xóa vĩnh viễn" trong trang của mục ở thùng rác (xác nhận hai bước).', 403, null, true);
    await khoaUrl(req);
    const ban = (await req.payload.findByID({ collection, id, trash: true, depth: 0, overrideAccess: true, req })) as unknown as Record<string, unknown>;
    if (!ban?.deletedAt) throw new APIError("Chỉ xóa vĩnh viễn được bản đã nằm trong thùng rác.", 400, null, true);
    const banGhi = await khoPayload(req.payload, req).timDuongDanTheoTro(loai, id);
    if (banGhi) throw new APIError(`Trang đang có đường dẫn /${banGhi.slug}/. Hãy gỡ (gộp 301 hoặc gỡ hẳn 410) trước khi xóa vĩnh viễn.`, 400, null, true);
    // Kiểm tham chiếu và xác nhận hai bước: src/lib/xoaVinhVien.ts (trước khi gọi delete với choPhepXoaVinhVien).
  };

  const afterDelete: CollectionAfterDeleteHook = async ({ id, doc, req }) => {
    await ghiNhatKy(req.payload, req, "xoa-vinh-vien", `${loai}:${id}`, { slug: doc?.slug });
    lamMoi(tag.timKiem);
  };

  return {
    beforeOperation: [khoaSomKhiGhi],
    beforeChange: [beforeChange],
    afterChange: [afterChange],
    beforeDelete: [beforeDelete],
    afterDelete: [afterDelete],
  };
}
