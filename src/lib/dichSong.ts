import type { Payload } from "payload";

import { duongDanChuan, khoaTra } from "./chuanHoaUrl";
import { laTuyenCoDinhDaDung } from "./tuyenDanhRieng";

/** Khóa tra của một đường dẫn nội bộ ("/a/b/?x#y" → "a/b"); null nếu không phải đường dẫn nội bộ hợp lệ. */
export function khoaNoiBo(u: string | null | undefined): string | null {
  if (!u || !u.startsWith("/") || u.startsWith("//")) return null;
  try {
    return khoaTra(new URL(u, "http://x").pathname);
  } catch {
    return null;
  }
}

/**
 * Tập khóa đang sống trong `urls`: tuyến cố định đã dựng hoặc có trong bảng Đường dẫn (cùng cách chuẩn hóa với proxy —
 * Codex P4-15). Dùng cho liên kết do người sửa nhập (menu, ô trang chủ): chỉ hiện liên kết khi đích trả 200.
 */
export async function dichDangSong(payload: Payload, urls: (string | null | undefined)[]): Promise<Set<string>> {
  const khoa = [...new Set(urls.map(khoaNoiBo).filter((k): k is string => k !== null))];
  const song = new Set<string>(khoa.filter(laTuyenCoDinhDaDung));
  const canTra = khoa.filter((k) => !song.has(k));
  if (canTra.length) {
    const dd = await payload.find({ collection: "duong-dan", where: { slug: { in: canTra } }, limit: canTra.length, depth: 0, overrideAccess: true, select: { slug: true } });
    for (const d of dd.docs as unknown as { slug: string }[]) song.add(d.slug);
  }
  return song;
}

/** href chuẩn (bỏ query/#) nếu đích đang sống, ngược lại null. */
export function hrefSong(u: string | null | undefined, song: Set<string>): string | null {
  const k = khoaNoiBo(u);
  return k !== null && song.has(k) ? duongDanChuan(k) : null;
}
