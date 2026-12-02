import config from "@payload-config";
import { sql } from "@payloadcms/db-postgres";
import { getPayload } from "payload";

import { BO_THEO_LOAI } from "@/lib/layTrang";
import { maNoiBo } from "@/lib/maNoiBo";
import { LOAI_KHONG_GIAN } from "@/collections/CongTrinh";
import { MOI_TRANG_CONG_TRINH, tongSoTrang, TUYEN_CO_DINH_PHAN_TRANG } from "@/lib/phanTrang";
import type { LoaiTrang } from "@/lib/vongDoiUrl";

/**
 * Xác thực lại một URL ngay trước khi proxy trả lời (Codex lượt 4–5):
 * đọc chuyển hướng, bảng Đường dẫn và phiên bản đã xuất bản mới nhất trong CÙNG MỘT snapshot DB (REPEATABLE READ, chỉ
 * đọc) — không thể có commit xen giữa biến 301 thành 404 hay ghép slug cũ với nội dung mới. Phiên bản là bản ghi bất biến,
 * trang đọc đúng mã phiên bản đó nên nội dung khớp snapshot này.
 *   GET ?khoa=<slug>  → { loai: "song", trang: { loai, bo, tro, phienBan }, soTrang? } | { loai: "chuyen", den } | { loai: "xoa-han" } | { loai: "khong-co" }
 * Nhóm sản phẩm, chuyên mục: kèm `soTrang` (đếm sản phẩm / bài đã xuất bản, chưa vào thùng rác, cùng snapshot) để proxy
 * trả 404 cho ?trang vượt phạm vi (Codex P3-14). Tuyến cố định dạng danh sách (/tin-tuc/, /cong-trinh/): chỉ trả số trang.
 * Chỉ gọi nội bộ qua loopback (header x-noi-bo; Caddy chặn /api/noi-bo/*).
 */
const KHONG_GIAN_HOP_LE = new Set(LOAI_KHONG_GIAN.map((l) => l.value));
type Drizzle = {
  execute: (q: unknown) => Promise<{ rows: Record<string, unknown>[] }>;
  transaction: <T>(fn: (tx: Drizzle) => Promise<T>, o?: { isolationLevel?: string; accessMode?: string }) => Promise<T>;
};

export async function GET(request: Request) {
  if (request.headers.get("x-noi-bo") !== maNoiBo()) return new Response("Không tìm thấy", { status: 404 });
  const khoa = new URL(request.url).searchParams.get("khoa") ?? "";
  const khongGian = new URL(request.url).searchParams.get("khong-gian") ?? "";
  const payload = await getPayload({ config });
  const db = (payload.db as unknown as { drizzle: Drizzle }).drizzle;

  const kq = await db.transaction(
    async (tx) => {
      await tx.execute(sql`SET LOCAL statement_timeout = 2000`);
      if (khoa === "cong-trinh") {
        // /cong-trinh/ (02/12): 12 mục/trang, đếm theo bộ lọc không gian (?khong-gian=, chỉ giá trị hợp lệ); giá trị lạ → trang
        // hiện trạng thái "không có nhóm này" (1 trang), không lặng lẽ hiện toàn bộ.
        if (khongGian && !KHONG_GIAN_HOP_LE.has(khongGian)) return { loai: "song", trang: null, soTrang: 1 };
        const n = (
          await tx.execute(
            khongGian
              ? sql`SELECT count(*)::int AS n FROM cong_trinh WHERE _status = 'published' AND deleted_at IS NULL AND loai_khong_gian = ${khongGian}`
              : sql`SELECT count(*)::int AS n FROM cong_trinh WHERE _status = 'published' AND deleted_at IS NULL`,
          )
        ).rows[0];
        return { loai: "song", trang: null, soTrang: tongSoTrang(Number(n?.n ?? 0), MOI_TRANG_CONG_TRINH) };
      }
      if (TUYEN_CO_DINH_PHAN_TRANG.includes(khoa)) {
        const bang = khoa === "tin-tuc" ? sql.raw("bai_viet") : sql.raw("cong_trinh");
        const n = (await tx.execute(sql`SELECT count(*)::int AS n FROM ${bang} WHERE _status = 'published' AND deleted_at IS NULL`)).rows[0];
        return { loai: "song", trang: null, soTrang: tongSoTrang(Number(n?.n ?? 0)) };
      }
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
      const trang = { loai: dd.loai, bo, tro: String(dd.tro), phienBan: v.id };
      if (dd.loai === "chuyen-muc") {
        const demBai = (
          await tx.execute(
            sql`SELECT count(DISTINCT b.id)::int AS n FROM bai_viet b JOIN bai_viet_rels r ON r.parent_id = b.id AND r.path = 'chuyenMuc' AND r.chuyen_muc_id = ${Number(dd.tro)} WHERE b._status = 'published' AND b.deleted_at IS NULL`,
          )
        ).rows[0];
        return { loai: "song", trang, soTrang: tongSoTrang(Number(demBai?.n ?? 0)) };
      }
      if (dd.loai !== "nhom-san-pham") return { loai: "song", trang };
      // FR-018: trang nhóm liệt kê sản phẩm của nhóm và mọi nhóm con đang xuất bản — CÙNG quy tắc với dieuKienSanPham
      // (src/lib/cayNhom.ts): cây gốc là loại thiết bị → theo nhóm chính (chưa có nhóm chính thì theo nhom); còn lại theo nhom.
      const dem = (
        await tx.execute(
          sql`WITH RECURSIVE cay AS (
                SELECT id FROM nhom_san_pham WHERE id = ${Number(dd.tro)}
                UNION SELECT n.id FROM nhom_san_pham n JOIN cay ON n.cha_id = cay.id WHERE n._status = 'published' AND n.deleted_at IS NULL
              ), len AS (
                SELECT id, cha_id, loai_nhom, 0 AS sau FROM nhom_san_pham WHERE id = ${Number(dd.tro)}
                UNION SELECT n.id, n.cha_id, n.loai_nhom, len.sau + 1 FROM nhom_san_pham n JOIN len ON n.id = len.cha_id
                WHERE n._status = 'published' AND n.deleted_at IS NULL
              ), goc AS (SELECT loai_nhom FROM len ORDER BY sau DESC LIMIT 1)
              SELECT count(DISTINCT p.id)::int AS n FROM san_pham p
              WHERE p._status = 'published' AND p.deleted_at IS NULL AND (
                CASE WHEN (SELECT loai_nhom FROM goc) = 'loai-thiet-bi'
                  THEN p.nhom_chinh_id IN (SELECT id FROM cay)
                    OR (p.nhom_chinh_id IS NULL AND EXISTS (SELECT 1 FROM san_pham_rels r WHERE r.parent_id = p.id AND r.path = 'nhom' AND r.nhom_san_pham_id IN (SELECT id FROM cay)))
                  ELSE EXISTS (SELECT 1 FROM san_pham_rels r WHERE r.parent_id = p.id AND r.path = 'nhom' AND r.nhom_san_pham_id IN (SELECT id FROM cay))
                END)`,
        )
      ).rows[0];
      // Trang hãng (nhóm loại "hãng", Mạnh chốt 30/11): không phân trang — chỉ trang 1, ?trang=2 trở lên là 404.
      const lh = (await tx.execute(sql`SELECT loai_nhom FROM nhom_san_pham WHERE id = ${Number(dd.tro)} LIMIT 1`)).rows[0];
      return { loai: "song", trang, soTrang: lh?.loai_nhom === "hang" ? 1 : tongSoTrang(Number(dem?.n ?? 0)) };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
  return Response.json(kq, { headers: { "Cache-Control": "no-store" } });
}
