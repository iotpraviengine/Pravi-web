import type { Payload, PayloadRequest } from "payload";

import type { BanGhiChuyenHuong, BanGhiDuongDan, KhoUrl, LoaiTrang, LyDo } from "../lib/vongDoiUrl";

/**
 * Kho URL thật trên Payload (Local API). BẮT BUỘC có `req` đang trong giao dịch đã lấy khóa URL (giaoDichUrl.ts); mọi lời gọi truyền `req` để chạy chung giao dịch với thao tác đang làm và
 * `overrideAccess` vì đây là hệ thống ghi.
 *
 * Cờ `req.context.heThong` báo cho hook của ChuyenHuong rằng bản ghi do hệ thống tạo (bỏ qua kiểm tra lặp và nhật ký).
 * Payload GỘP `context` của lời gọi con vào `req.context` dùng chung, nên không truyền `context` mà bật cờ ngay trước
 * lời gọi và trả lại giá trị cũ ngay sau — nếu không, cờ lan sang hook của thao tác bên ngoài (lỗi đã gặp khi chạy thật).
 */
export function khoPayload(payload: Payload, req: PayloadRequest): KhoUrl {
  const chung = { req, overrideAccess: true, depth: 0 } as const;

  async function heThong<T>(fn: () => Promise<T>): Promise<T> {
    const truoc = req.context.heThong;
    req.context.heThong = true;
    try {
      return await fn();
    } finally {
      req.context.heThong = truoc;
    }
  }

  const dd = (x: unknown): BanGhiDuongDan => { const d = x as Record<string, unknown>; return {
    id: d.id as string | number,
    slug: String(d.slug),
    loai: d.loai as LoaiTrang,
    tro: String(d.tro),
  }; };
  const ch = (x: unknown): BanGhiChuyenHuong => { const d = x as Record<string, unknown>; return {
    id: d.id as string | number,
    tu: String(d.tu),
    den: (d.den as string | null) ?? null,
    lyDo: d.lyDo as LyDo,
    thucThe: (d.thucThe as string | null) ?? null,
  }; };

  return {
    async timDuongDanTheoSlug(slug) {
      const r = await payload.find({ collection: "duong-dan", where: { slug: { equals: slug } }, limit: 1, ...chung });
      return r.docs[0] ? dd(r.docs[0]) : null;
    },
    async timDuongDanTheoTro(loai, tro) {
      const r = await payload.find({
        collection: "duong-dan",
        where: { and: [{ loai: { equals: loai } }, { tro: { equals: String(tro) } }] },
        limit: 1,
        ...chung,
      });
      return r.docs[0] ? dd(r.docs[0]) : null;
    },
    themDuongDan: (b) => heThong(async () => void (await payload.create({ collection: "duong-dan", data: { ...b, tro: String(b.tro) }, ...chung }))),
    suaSlugDuongDan: (id, slug) => heThong(async () => void (await payload.update({ collection: "duong-dan", id, data: { slug }, ...chung }))),
    xoaDuongDan: (id) => heThong(async () => void (await payload.delete({ collection: "duong-dan", id, ...chung }))),
    async timChuyenHuongTheoTu(tu) {
      const r = await payload.find({ collection: "chuyen-huong", where: { tu: { equals: tu } }, limit: 1, ...chung });
      return r.docs[0] ? ch(r.docs[0]) : null;
    },
    async timChuyenHuongTheoDen(den) {
      const r = await payload.find({ collection: "chuyen-huong", where: { den: { equals: den } }, limit: 0, pagination: false, ...chung });
      return r.docs.map(ch);
    },
    themChuyenHuong: (b) => heThong(async () => void (await payload.create({ collection: "chuyen-huong", data: b, ...chung }))),
    suaDenChuyenHuong: (id, den) => heThong(async () => void (await payload.update({ collection: "chuyen-huong", id, data: { den }, ...chung }))),
    xoaChuyenHuong: (id) => heThong(async () => void (await payload.delete({ collection: "chuyen-huong", id, ...chung }))),
    tangPhienBan: () =>
      heThong(async () => {
        const g = await payload.findGlobal({ slug: "phien-ban-url", ...chung });
        await payload.updateGlobal({ slug: "phien-ban-url", data: { so: Number(g.so ?? 0) + 1 }, ...chung });
      }),
  };
}
