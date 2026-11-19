import config from "@payload-config";
import { sql } from "@payloadcms/db-postgres";
import { getPayload } from "payload";

import { BO_THEO_LOAI } from "@/lib/layTrang";
import { maNoiBo } from "@/lib/maNoiBo";
import type { LoaiTrang } from "@/lib/vongDoiUrl";

/**
 * Xác thực lại một URL ngay trước khi proxy trả lời (Codex lượt 4–5):
 * đọc chuyển hướng, bảng Đường dẫn và phiên bản đã xuất bản mới nhất trong CÙNG MỘT snapshot DB (REPEATABLE READ, chỉ
 * đọc) — không thể có commit xen giữa biến 301 thành 404 hay ghép slug cũ với nội dung mới. Phiên bản là bản ghi bất biến,
 * trang đọc đúng mã phiên bản đó nên nội dung khớp snapshot này.
 *   GET ?khoa=<slug>  → { loai: "song", trang: { loai, bo, tro, phienBan } } | { loai: "chuyen", den } | { loai: "xoa-han" } | { loai: "khong-co" }
 * Chỉ gọi nội bộ qua loopback (header x-noi-bo; Caddy chặn /api/noi-bo/*).
 */
type Drizzle = {
  execute: (q: unknown) => Promise<{ rows: Record<string, unknown>[] }>;
  transaction: <T>(fn: (tx: Drizzle) => Promise<T>, o?: { isolationLevel?: string; accessMode?: string }) => Promise<T>;
};

export async function GET(request: Request) {
  if (request.headers.get("x-noi-bo") !== maNoiBo()) return new Response("Không tìm thấy", { status: 404 });
  const khoa = new URL(request.url).searchParams.get("khoa") ?? "";
  const payload = await getPayload({ config });
  const db = (payload.db as unknown as { drizzle: Drizzle }).drizzle;

  const kq = await db.transaction(
    async (tx) => {
      await tx.execute(sql`SET LOCAL statement_timeout = 2000`);
      const ch = (await tx.execute(sql`SELECT ly_do, den FROM chuyen_huong WHERE tu = ${khoa} LIMIT 1`)).rows[0];
      if (ch) return ch.ly_do === "xoa-han" ? { loai: "xoa-han" } : { loai: "chuyen", den: String(ch.den) };
      const dd = (await tx.execute(sql`SELECT loai, tro FROM duong_dan WHERE slug = ${khoa} LIMIT 1`)).rows[0];
      const bo = dd ? BO_THEO_LOAI[dd.loai as LoaiTrang] : undefined;
      if (!dd || !bo) return { loai: "khong-co" };
      // Tên bảng phiên bản của Payload: _<slug bộ, gạch dưới>_v — bo lấy từ danh sách cố định, không từ người dùng.
      const bangPhienBan = sql.raw(`"_${String(bo).replace(/-/g, "_")}_v"`);
      const v = (
        await tx.execute(
          sql`SELECT id FROM ${bangPhienBan} WHERE parent_id = ${Number(dd.tro)} AND version__status = 'published' ORDER BY updated_at DESC LIMIT 1`,
        )
      ).rows[0];
      if (!v) return { loai: "khong-co" };
      return { loai: "song", trang: { loai: dd.loai, bo, tro: String(dd.tro), phienBan: v.id } };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
  return Response.json(kq, { headers: { "Cache-Control": "no-store" } });
}
