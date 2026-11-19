import config from "@payload-config";
import { getPayload, type CollectionSlug } from "payload";

import type { LoaiTrang } from "./vongDoiUrl";

/** Bộ sưu tập ứng với từng loại trang trong bảng Đường dẫn. Bộ chưa dựng thì chưa có ở đây. */
export const BO_THEO_LOAI: Partial<Record<LoaiTrang, CollectionSlug>> = {
  "cong-thu": "cong-thu",
};

export type TrangDaTra = { loai: LoaiTrang; slug: string; doc: Record<string, unknown> };

/** Tra bảng Đường dẫn theo slug rồi lấy bản ĐÃ XUẤT BẢN của tài liệu (quyền của khách — không overrideAccess). */
export async function layTrangTheoSlug(slug: string): Promise<TrangDaTra | null> {
  const payload = await getPayload({ config });
  const dd = await payload.find({ collection: "duong-dan", where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true });
  const ban = dd.docs[0];
  if (!ban) return null;
  const loai = ban.loai as LoaiTrang;
  const bo = BO_THEO_LOAI[loai];
  if (!bo) return null;
  const kq = await payload.find({ collection: bo, where: { id: { equals: ban.tro } }, limit: 1, depth: 1, draft: false, overrideAccess: false, showHiddenFields: false });
  const doc = kq.docs[0] as unknown as Record<string, unknown> | undefined;
  if (!doc) return null;
  // wpId là trường nội bộ (khách không đọc được) — lấy riêng chỉ để dựng định danh skv:id cho trình quét.
  const ma = await payload.findByID({ collection: bo, id: doc.id as string | number, depth: 0, overrideAccess: true });
  return { loai, slug, doc: { ...doc, wpId: (ma as unknown as { wpId?: number | null }).wpId ?? null } };
}
