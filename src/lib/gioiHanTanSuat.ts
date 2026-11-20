/**
 * Giới hạn tần suất form báo giá (T051): 5 lần / 10 phút theo IP.
 *
 * Lấy IP (contracts/bao-gia-api.md):
 * - Chỉ tin `CF-Connecting-IP` khi bật `TIN_CLOUDFLARE=1` — đặt ở production, nơi Caddy CHỈ nhận kết nối từ dải IP
 *   Cloudflare (cấu hình ở T088). Trên máy tính/thử không bật.
 * - Còn lại: `X-Forwarded-For` do Caddy đặt (Caddy không tin X-Forwarded-For từ client không đáng tin, nên giá trị là IP kết
 *   nối thật tới Caddy). Next không mở cổng ra ngoài ở production nên không ai gửi thẳng header giả được.
 * Bộ đếm trong bộ nhớ tiến trình (một container); khởi động lại thì đếm lại — chấp nhận được với mục đích chống spam.
 */
import { createHash } from "node:crypto";

const SO_LAN = 5;
const KHUNG_MS = 10 * 60 * 1000;
const lich = new Map<string, number[]>();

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

/** Ghi một lần gửi; trả false nếu đã vượt giới hạn trong khung 10 phút. */
export function choPhep(ip: string, bayGio = Date.now()): boolean {
  const khoa = bamIp(ip);
  const ds = (lich.get(khoa) ?? []).filter((t) => bayGio - t < KHUNG_MS);
  if (ds.length >= SO_LAN) {
    lich.set(khoa, ds);
    return false;
  }
  ds.push(bayGio);
  lich.set(khoa, ds);
  // Dọn khóa cũ để bộ nhớ không phình.
  if (lich.size > 5000) for (const [k, v] of lich) if (!v.some((t) => bayGio - t < KHUNG_MS)) lich.delete(k);
  return true;
}
