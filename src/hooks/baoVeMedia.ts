/**
 * Media đang là tệp của một tài liệu làm nguồn cho thông số đã đối chiếu: không được thay tệp, đổi đường dẫn, đưa vào
 * thùng rác hay xóa vĩnh viễn (Codex P3-05, P3-21). Chạy ở `beforeOperation` — TRƯỚC khi Payload xóa/ghi tệp (bước xử lý
 * tệp của update chạy trước beforeChange), nên yêu cầu bị từ chối không đổi byte nào trên đĩa.
 * Muốn đổi: bỏ đối chiếu các hàng đó, đổi tài liệu, đối chiếu lại.
 */
import { APIError, type CollectionBeforeDeleteHook, type CollectionBeforeOperationHook, type PayloadRequest } from "payload";

const TRUONG_TEP = ["filename", "duongDanCu", "mimeType", "filesize", "url", "width", "height", "focalX", "focalY"];

async function taiLieuNguonDung(req: PayloadRequest, mediaId: number | string): Promise<string | null> {
  const tls = (await req.payload.find({ collection: "tai-lieu", where: { file: { equals: mediaId } }, limit: 0, pagination: false, depth: 0, overrideAccess: true, trash: true, req })).docs;
  for (const tl of tls) {
    const dung = await req.payload.find({ collection: "san-pham", where: { "thongSo.nguonTaiLieu": { equals: tl.id } }, limit: 1, depth: 0, overrideAccess: true, req });
    if (dung.totalDocs) return `Tệp này là căn cứ của tài liệu "${tl.ten}" đang làm nguồn thông số (${dung.totalDocs} sản phẩm). Bỏ đối chiếu trước khi thay, gỡ hay xóa tệp.`;
  }
  return null;
}

async function idsCuaThaoTac(req: PayloadRequest, args: { id?: number | string; where?: unknown }): Promise<(number | string)[]> {
  if (args.id !== undefined) return [args.id];
  if (!args.where) return [];
  const r = await req.payload.find({ collection: "media", where: args.where as never, limit: 0, pagination: false, depth: 0, overrideAccess: true, trash: true, req });
  return r.docs.map((d) => d.id);
}

export const chanMediaNguon: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (req.context?.heThong || !["update", "updateByID", "delete", "deleteByID"].includes(operation)) return args;
  const a = args as { id?: number | string; where?: unknown; data?: Record<string, unknown> };
  const laXoa = operation === "delete" || operation === "deleteByID";
  const coTepMoi = Boolean((req as { file?: unknown }).file) || Boolean((a.data as { file?: unknown } | undefined)?.file);
  const doiTep = TRUONG_TEP.some((k) => a.data?.[k] !== undefined);
  const vaoThungRac = Boolean(a.data?.deletedAt);
  if (!laXoa && !coTepMoi && !doiTep && !vaoThungRac) return args;
  for (const id of await idsCuaThaoTac(req, a)) {
    const loi = await taiLieuNguonDung(req, id);
    if (loi) throw new APIError(loi, 400, null, true);
  }
  return args;
};

/** Lớp thứ hai cho xóa vĩnh viễn (kể cả khi gọi theo đường khác). */
export const chanXoaMediaNguon: CollectionBeforeDeleteHook = async ({ id, req, context }) => {
  if (context?.heThong) return;
  const loi = await taiLieuNguonDung(req, id);
  if (loi) throw new APIError(loi, 400, null, true);
};
