import config from "@payload-config";
import { getPayload } from "payload";

import { BO_THEO_LOAI } from "@/lib/layTrang";
import { maNoiBo } from "@/lib/maNoiBo";
import type { LoaiTrang } from "@/lib/vongDoiUrl";

/**
 * Xác thực lại một URL "sống" ngay trước khi proxy cho qua (Codex lượt 4, mục 1):
 * trả phiên bản ĐÃ XUẤT BẢN mới nhất của tài liệu — bản ghi phiên bản là bất biến, nên trang dựng đúng nội dung đã được
 * xác nhận ở đây, không tra lại theo slug (không còn kẽ hở slug đổi giữa lúc kiểm và lúc dựng → soft 404).
 *   GET ?khoa=<slug>  → { loai: "song", trang: { loai, bo, tro, phienBan } } | { loai: "chuyen", den } | { loai: "xoa-han" } | { loai: "khong-co" }
 * Chỉ gọi nội bộ qua loopback (header x-noi-bo; Caddy chặn /api/noi-bo/*).
 */
export async function GET(request: Request) {
  if (request.headers.get("x-noi-bo") !== maNoiBo()) return new Response("Không tìm thấy", { status: 404 });
  const khoa = new URL(request.url).searchParams.get("khoa") ?? "";
  const payload = await getPayload({ config });
  const kieu = { depth: 0, overrideAccess: true, limit: 1 } as const;

  const ch = await payload.find({ collection: "chuyen-huong", where: { tu: { equals: khoa } }, ...kieu });
  if (ch.docs[0]) return Response.json(ch.docs[0].lyDo === "xoa-han" ? { loai: "xoa-han" } : { loai: "chuyen", den: ch.docs[0].den });

  const dd = await payload.find({ collection: "duong-dan", where: { slug: { equals: khoa } }, ...kieu });
  const ban = dd.docs[0];
  const bo = ban ? BO_THEO_LOAI[ban.loai as LoaiTrang] : undefined;
  if (!ban || !bo) return Response.json({ loai: "khong-co" });

  const v = await payload.findVersions({
    collection: bo,
    where: { and: [{ parent: { equals: ban.tro } }, { "version._status": { equals: "published" } }] },
    sort: "-updatedAt",
    ...kieu,
  });
  const phienBan = v.docs[0]?.id;
  if (!phienBan) return Response.json({ loai: "khong-co" });
  return Response.json({ loai: "song", trang: { loai: ban.loai, bo, tro: ban.tro, phienBan } }, { headers: { "Cache-Control": "no-store" } });
}
