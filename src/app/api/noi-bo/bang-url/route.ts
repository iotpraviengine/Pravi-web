import config from "@payload-config";
import { getPayload } from "payload";

import { maNoiBo } from "@/lib/maNoiBo";

/**
 * Bảng URL cho proxy (phương án B ở docs/ghi-chu-next16.md) — bản THỬ của T009 đọc bộ `cong-thu`.
 * T020 thay bằng bảng Đường dẫn + Chuyển hướng thật và số phiên bản.
 * Route handler chạy trong tiến trình server nên có thể giữ bản chụp trong bộ nhớ 30 giây.
 */
type Bang = { taoLuc: number; duongDan: string[]; chuyenHuong: Record<string, string>; xoaHan: string[] };
let banChup: Bang | null = null;

async function nap(): Promise<Bang> {
  const payload = await getPayload({ config });
  const kq = await payload.find({ collection: "cong-thu", limit: 10000, depth: 0, pagination: false });
  const bang: Bang = { taoLuc: Date.now(), duongDan: [], chuyenHuong: {}, xoaHan: [] };
  for (const d of kq.docs) {
    const slug = String(d.slug).toLowerCase().replace(/^\/+|\/+$/g, "");
    if (d.xoaHan) bang.xoaHan.push(slug);
    else if (d.chuyenToi) bang.chuyenHuong[slug] = String(d.chuyenToi);
    else bang.duongDan.push(slug);
  }
  return bang;
}

export async function GET(request: Request) {
  if (request.headers.get("x-noi-bo") !== maNoiBo()) return new Response("Không có quyền", { status: 403 });
  if (!banChup || Date.now() - banChup.taoLuc > 30_000) banChup = await nap();
  return Response.json(banChup, { headers: { "Cache-Control": "no-store" } });
}
