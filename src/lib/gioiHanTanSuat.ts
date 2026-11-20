/**
 * Giới hạn tần suất form báo giá (T051): 5 lần / 10 phút theo IP — bộ đếm DÙNG CHUNG trong Postgres (bảng `dem_gui`),
 * nguyên tử nhờ khóa tư vấn theo khóa IP trong một giao dịch, nên nhiều tiến trình/container vẫn đếm đúng (Codex P4-04).
 *
 * Lấy IP (contracts/bao-gia-api.md):
 * - Chỉ tin `CF-Connecting-IP` khi `TIN_CLOUDFLARE=1` — đặt ở production khi Caddy CHỈ nhận kết nối từ dải IP Cloudflare
 *   (T088).
 * - Còn lại: phần tử ĐẦU của `X-Forwarded-For` do Caddy đặt. Caddy production không tin header này từ client; Caddy máy
 *   tính tin dải mạng riêng (để test giả nhiều IP qua đúng đường Caddy). Next không mở cổng ra ngoài ở production.
 */
import { createHash } from "node:crypto";

import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";

export const SO_LAN = 5;
const KHUNG_PHUT = 10;

export function layIp(h: Headers): string {
  if (process.env.TIN_CLOUDFLARE === "1") {
    const cf = h.get("cf-connecting-ip")?.trim();
    if (cf) return cf;
  }
  const xff = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return xff || "khong-ro";
}

/** Băm IP để lưu (không lưu IP thô — data-model YeuCauBaoGia.ipBam). */
export const bamIp = (ip: string) => createHash("sha256").update(`ip:${process.env.PAYLOAD_SECRET ?? ""}:${ip}`).digest("hex").slice(0, 32);

type Drizzle = {
  execute: (q: unknown) => Promise<{ rows: Record<string, unknown>[] }>;
  transaction: <T>(fn: (tx: Drizzle) => Promise<T>) => Promise<T>;
};

/** Ghi một lần gửi; trả false nếu đã đủ 5 lần trong 10 phút (lần này không được tính). */
export async function choPhep(payload: Payload, ip: string): Promise<boolean> {
  const khoa = bamIp(ip);
  const d = (payload.db as unknown as { drizzle: Drizzle }).drizzle;
  const duoc = await d.transaction(async (tx) => {
    // Không chờ khóa vô hạn: DB nghẽn → lỗi sau 3 giây, route trả 503 kèm hotline (P4-19).
    await tx.execute(sql`SET LOCAL lock_timeout = '3s'`);
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`dem-gui:${khoa}`}))`);
    await tx.execute(sql`DELETE FROM dem_gui WHERE khoa = ${khoa} AND luc < now() - make_interval(mins => ${KHUNG_PHUT})`);
    const n = Number((await tx.execute(sql`SELECT count(*)::int AS n FROM dem_gui WHERE khoa = ${khoa}`)).rows[0]?.n ?? 0);
    if (n >= SO_LAN) return false;
    await tx.execute(sql`INSERT INTO dem_gui (khoa, luc, updated_at, created_at) VALUES (${khoa}, now(), now(), now())`);
    return true;
  });
  // Dọn hàng cũ của mọi khóa thỉnh thoảng (1/50 lần), NGOÀI giao dịch phục vụ form và không chờ (P4-19).
  if (Math.random() < 0.02) void d.execute(sql`DELETE FROM dem_gui WHERE luc < now() - make_interval(mins => ${KHUNG_PHUT})`).catch(() => undefined);
  return duoc;
}
