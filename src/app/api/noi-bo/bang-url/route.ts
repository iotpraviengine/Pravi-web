import config from "@payload-config";
import { sql } from "@payloadcms/db-postgres";
import { getPayload } from "payload";

import type { BangUrl } from "@/lib/bangUrl";
import { maNoiBo } from "@/lib/maNoiBo";

/**
 * Bảng URL cho proxy (T020). Chỉ gọi nội bộ qua loopback (header x-noi-bo; Caddy chặn /api/noi-bo/* từ ngoài — SKV-17).
 *   GET ?chi=so  → { so }            (proxy hỏi ở mỗi yêu cầu)
 *   GET          → BangUrl đầy đủ    (chỉ khi số phiên bản đổi)
 * SKV-08: số phiên bản và hai bảng được đọc trong MỘT giao dịch REPEATABLE READ → bản chụp nhất quán.
 */
type Drizzle = {
  execute: (q: unknown) => Promise<{ rows: Record<string, unknown>[] }>;
  transaction: <T>(fn: (tx: Drizzle) => Promise<T>, o?: { isolationLevel?: string; accessMode?: string }) => Promise<T>;
};

let daDung: BangUrl | null = null;

async function db(): Promise<Drizzle> {
  const payload = await getPayload({ config });
  return (payload.db as unknown as { drizzle: Drizzle }).drizzle;
}

async function laySo(): Promise<number> {
  return (await db()).transaction(async (tx) => {
    await tx.execute(sql`SET LOCAL statement_timeout = 2000`);
    return Number((await tx.execute(sql`SELECT so FROM phien_ban_url LIMIT 1`)).rows[0]?.so ?? 0);
  });
}

async function dungBang(): Promise<BangUrl> {
  return (await db()).transaction(
    async (tx) => {
      await tx.execute(sql`SET LOCAL statement_timeout = 5000`); // giới hạn ở Postgres, không chỉ ở phía proxy
      const so = Number((await tx.execute(sql`SELECT so FROM phien_ban_url LIMIT 1`)).rows[0]?.so ?? 0);
      const dd = await tx.execute(sql`SELECT slug FROM duong_dan`);
      const ch = await tx.execute(sql`SELECT tu, den, ly_do FROM chuyen_huong`);
      const bang: BangUrl = { so, duongDan: dd.rows.map((r) => String(r.slug)), chuyenHuong: [], xoaHan: [] };
      for (const c of ch.rows) {
        if (c.ly_do === "xoa-han") bang.xoaHan.push(String(c.tu));
        else if (c.den) bang.chuyenHuong.push([String(c.tu), String(c.den)]);
      }
      return bang;
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

export async function GET(request: Request) {
  if (request.headers.get("x-noi-bo") !== maNoiBo()) return new Response("Không tìm thấy", { status: 404 });
  const so = await laySo();
  if (new URL(request.url).searchParams.get("chi") === "so") return Response.json({ so }, { headers: { "Cache-Control": "no-store" } });
  if (!daDung || daDung.so !== so) daDung = await dungBang();
  return Response.json(daDung, { headers: { "Cache-Control": "no-store" } });
}
