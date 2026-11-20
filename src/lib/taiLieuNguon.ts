/**
 * Đọc các tài liệu nguồn kèm trạng thái tệp (Codex P3-05, P3-22). Một chỗ cho lúc lưu, lúc dựng trang, API.
 * Tài liệu "có tệp dùng được" chỉ khi: Media còn (không trong thùng rác), là PDF, tệp THỰC SỰ có trên đĩa phục vụ, và
 * SHA-256 của chính các byte đó bằng `TaiLieu.checksum` (checksum chỉ hệ thống ghi — quyền ghi qua API bị khóa).
 * Băm có bộ nhớ đệm theo (đường dẫn, kích thước, thời điểm sửa) để không đọc lại tệp mỗi lần dựng trang.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import type { Payload, PayloadRequest } from "payload";

import type { TaiLieuNguon } from "./thongSoCongKhai";

type Ref = number | string | { id: number | string } | null | undefined;
const idCua = (x: Ref) => (x && typeof x === "object" ? x.id : x);

export type TaiLieuDoc = { id: number | string; ten: string; tenBan?: string | null; urlHang?: string | null; hang?: Ref; loai?: string; file?: Ref; checksum?: string | null };
type MediaDoc = { id: number | string; mimeType?: string; duongDanCu?: string; filename?: string; deletedAt?: string | null };

const boDem = new Map<string, string>();
/** SHA-256 của tệp phục vụ (null nếu không có). */
function bamTep(f: string): string | null {
  if (!existsSync(f)) return null;
  const st = statSync(f);
  const khoa = `${f}|${st.size}|${st.mtimeMs}`;
  if (!boDem.has(khoa)) boDem.set(khoa, createHash("sha256").update(readFileSync(f)).digest("hex"));
  return boDem.get(khoa)!;
}

/** Đường dẫn trên đĩa của tệp mà Media phục vụ: tệp WordPress cũ (UPLOADS_DIR) hoặc tệp tải lên mới (MEDIA_DIR). */
export function tepTrenDia(m: MediaDoc): string | null {
  if (m.duongDanCu?.startsWith("/wp-content/uploads/")) {
    return path.join(path.resolve(/*turbopackIgnore: true*/ process.env.UPLOADS_DIR ?? "du-lieu/uploads"), decodeURIComponent(m.duongDanCu.slice("/wp-content/uploads/".length)));
  }
  if (m.filename) return path.join(path.resolve(/*turbopackIgnore: true*/ process.env.MEDIA_DIR ?? "media"), m.filename);
  return null;
}

export async function docTaiLieuNguon(payload: Payload, ids: (number | string)[], req?: PayloadRequest): Promise<Map<string, { doc: TaiLieuDoc; nguon: TaiLieuNguon }>> {
  const kq = new Map<string, { doc: TaiLieuDoc; nguon: TaiLieuNguon }>();
  if (!ids.length) return kq;
  const tls = (await payload.find({ collection: "tai-lieu", where: { id: { in: ids } }, limit: ids.length, pagination: false, depth: 0, overrideAccess: true, req })).docs as unknown as TaiLieuDoc[];
  const idMedia = [...new Set(tls.map((t) => idCua(t.file)).filter((x): x is number | string => x !== null && x !== undefined))];
  const media = idMedia.length
    ? ((await payload.find({ collection: "media", where: { id: { in: idMedia } }, limit: idMedia.length, pagination: false, depth: 0, overrideAccess: true, req })).docs as unknown as MediaDoc[])
    : [];
  const mediaTheoId = new Map(media.map((m) => [String(m.id), m]));
  for (const t of tls) {
    const m = idCua(t.file) ? mediaTheoId.get(String(idCua(t.file))) : undefined;
    const f = m && m.mimeType === "application/pdf" && !m.deletedAt ? tepTrenDia(m) : null;
    const tepDung = Boolean(f && t.checksum && bamTep(f) === t.checksum);
    kq.set(String(t.id), { doc: t, nguon: { hang: idCua(t.hang) ?? null, loai: t.loai, tepDung, urlHang: t.urlHang } });
  }
  return kq;
}
