import config from "@payload-config";
import { getPayload } from "payload";

import type { BangUrl } from "@/lib/bangUrl";
import { maNoiBo } from "@/lib/maNoiBo";

/**
 * Bảng URL cho proxy (T020). Chỉ gọi nội bộ (header x-noi-bo).
 *   GET ?chi=so  → { so }            (rẻ — proxy hỏi mỗi 30 giây)
 *   GET          → BangUrl đầy đủ    (chỉ khi số phiên bản đổi)
 * Giữ bản dựng sẵn theo số phiên bản trong bộ nhớ tiến trình server.
 */
let daDung: BangUrl | null = null;

async function laySo(): Promise<number> {
  const payload = await getPayload({ config });
  const g = await payload.findGlobal({ slug: "phien-ban-url", depth: 0, overrideAccess: true });
  return Number(g.so ?? 0);
}

async function dungBang(so: number): Promise<BangUrl> {
  const payload = await getPayload({ config });
  const [dd, ch] = await Promise.all([
    payload.find({ collection: "duong-dan", limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { slug: true } }),
    payload.find({ collection: "chuyen-huong", limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { tu: true, den: true, lyDo: true } }),
  ]);
  const bang: BangUrl = { so, duongDan: [], chuyenHuong: {}, xoaHan: [] };
  for (const d of dd.docs) bang.duongDan.push(String(d.slug));
  for (const c of ch.docs) {
    if (c.lyDo === "xoa-han") bang.xoaHan.push(String(c.tu));
    else if (c.den) bang.chuyenHuong[String(c.tu)] = String(c.den);
  }
  return bang;
}

export async function GET(request: Request) {
  if (request.headers.get("x-noi-bo") !== maNoiBo()) return new Response("Không có quyền", { status: 403 });
  const so = await laySo();
  if (new URL(request.url).searchParams.get("chi") === "so") return Response.json({ so }, { headers: { "Cache-Control": "no-store" } });
  if (!daDung || daDung.so !== so) daDung = await dungBang(so);
  return Response.json(daDung, { headers: { "Cache-Control": "no-store" } });
}
