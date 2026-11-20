/**
 * T073 — xóa vĩnh viễn (chỉ quản trị viên): mục phải đang trong thùng rác, xác nhận lần hai bằng cách gõ lại đường dẫn (hoặc
 * tên), bị chặn khi còn nội dung khác tham chiếu tới (kể cả nội dung trong thùng rác, vì có thể khôi phục), ghi nhật ký.
 * Tham chiếu dò TỰ ĐỘNG từ cấu hình mọi collection (quan hệ, upload, trong group/array/tabs…), không danh sách viết tay.
 * Ảnh/tệp (media) không xóa vĩnh viễn qua đây — xóa media là xóa tệp gốc.
 */
import type { CollectionSlug, Field, Payload, PayloadRequest } from "payload";

import { ghiNhatKy } from "../collections/NhatKy";

export const BO_XOA_DUOC = ["san-pham", "nhom-san-pham", "bai-viet", "chuyen-muc", "trang", "cong-trinh", "tai-lieu", "thuong-hieu", "cong-thu"] as const;
export type BoXoaDuoc = (typeof BO_XOA_DUOC)[number];

/** Đường dẫn (dạng a.b.c) của mọi trường quan hệ/upload trỏ tới `dich`, gồm cả trong group, array, tabs, row, collapsible. */
export function duongThamChieu(fields: Field[], dich: string, tienTo = ""): string[] {
  const out: string[] = [];
  for (const f of fields) {
    const ff = f as Field & { name?: string; type: string; relationTo?: string | string[]; fields?: Field[]; tabs?: { name?: string; fields: Field[] }[] };
    const ten = ff.name ? `${tienTo}${ff.name}` : null;
    if ((ff.type === "relationship" || ff.type === "upload") && ten) {
      const toi = Array.isArray(ff.relationTo) ? ff.relationTo : [ff.relationTo];
      if (toi.includes(dich)) out.push(ten);
    } else if ((ff.type === "group" || ff.type === "array") && ten && ff.fields) out.push(...duongThamChieu(ff.fields, dich, `${ten}.`));
    else if ((ff.type === "row" || ff.type === "collapsible") && ff.fields) out.push(...duongThamChieu(ff.fields, dich, tienTo));
    else if (ff.type === "tabs" && ff.tabs) for (const t of ff.tabs) out.push(...duongThamChieu(t.fields, dich, t.name ? `${tienTo}${t.name}.` : tienTo));
  }
  return out;
}

/** Danh sách "bộ: số mục" còn tham chiếu tới (bo, id). */
export async function timThamChieu(payload: Payload, bo: string, id: number | string): Promise<{ bo: string; truong: string; so: number }[]> {
  const kq: { bo: string; truong: string; so: number }[] = [];
  for (const c of payload.config.collections) {
    if (c.slug.startsWith("payload-")) continue;
    for (const truong of duongThamChieu(c.fields, bo)) {
      const where = { and: [{ [truong]: { in: [id] } }, ...(c.slug === bo ? [{ id: { not_equals: id } }] : [])] };
      const so = (await payload.count({ collection: c.slug as CollectionSlug, where: where as never, overrideAccess: true, trash: Boolean(c.trash) } as never)).totalDocs;
      if (so) kq.push({ bo: c.slug, truong, so });
    }
  }
  return kq;
}

export class LoiXoa extends Error {
  constructor(
    msg: string,
    public ma: number,
  ) {
    super(msg);
  }
}

/** Chữ quản trị viên phải gõ lại để xác nhận: đường dẫn nếu có, không thì tên. */
export const chuXacNhan = (d: Record<string, unknown>) => String(d.slug ?? d.ten ?? d.tieuDe ?? "").trim();

export async function xoaVinhVien(req: PayloadRequest, bo: string, id: number | string, xacNhan: string) {
  if ((req.user as { vaiTro?: string } | null)?.vaiTro !== "quan-tri") throw new LoiXoa("Chỉ quản trị viên được xóa vĩnh viễn.", 403);
  if (!(BO_XOA_DUOC as readonly string[]).includes(bo)) throw new LoiXoa("Loại nội dung này không xóa vĩnh viễn được ở đây.", 400);
  const payload = req.payload;
  const d = (await payload.findByID({ collection: bo as BoXoaDuoc, id, trash: true, draft: true, depth: 0, overrideAccess: true }).catch(() => null)) as Record<string, unknown> | null;
  if (!d) throw new LoiXoa("Không tìm thấy mục cần xóa.", 404);
  if (!d.deletedAt) throw new LoiXoa("Chỉ xóa vĩnh viễn được mục đang trong thùng rác. Đưa vào thùng rác trước.", 400);
  const can = chuXacNhan(d);
  if (!can || xacNhan.trim() !== can) throw new LoiXoa(`Xác nhận chưa đúng: gõ lại chính xác "${can}".`, 400);
  const tc = await timThamChieu(payload, bo, id);
  if (tc.length)
    throw new LoiXoa(`Còn nội dung tham chiếu tới mục này: ${tc.map((t) => `${t.bo}.${t.truong} (${t.so})`).join(", ")}. Gỡ các liên kết đó trước.`, 409);
  await payload.delete({ collection: bo as BoXoaDuoc, id, overrideAccess: true, trash: true, context: { choPhepXoaVinhVien: true }, req } as never);
  await ghiNhatKy(payload, req, "xoa-vinh-vien", `${bo}:${id}`, { xacNhan: can });
}
