/**
 * Phát hiện số liệu kỹ thuật trong văn (hiến pháp II) — dùng chung cho bộ nhập, hook lưu từ CMS và test T046.
 * "Văn" gồm chữ hiển thị VÀ các thuộc tính đọc được (alt, title, aria-label) — Codex P3-02.
 */
import { parse } from "node-html-parser";

import type { HangThongSo } from "./thongSoCongKhai";

const BIEU_TUONG = /[✅✔⭐★☆\u{1F31F}️]/gu;
export const sachChu = (s: string) => s.replace(BIEU_TUONG, "").replace(/ /g, " ").replace(/\s+/g, " ").trim();

/** Số + đơn vị kỹ thuật (nits, mm, Hz, W, cd/m², V, kg, inch, bit, px, °C…). */
export const SO_DON_VI = /\d+(?:[.,]\d+)?\s?(?:nits?|cd\/m²|cd\/m2|mm|cm|hz|khz|w\b|kw|v\b|kg|inch|"|bit|px|pixel|điểm ảnh|gbps|mbps|°c|ip\d{2}|k\b|fps|l\b|lít|lumen|lm\b|lux|mét|m\b)/i;
/** Dòng "nhãn: số". */
const NHAN_SO = /[^\s:：][^:：\n]{0,40}[:：]\s*\d[^\n]*/g;

/** Chữ hiển thị + alt/title/aria-label, mỗi khối một dòng. */
export function vanCuaHtml(html: string | null | undefined): string {
  const goc = parse((html ?? "").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|li|div|h\d|td|th|tr)>/gi, "$&\n"));
  const thuocTinh = goc
    .querySelectorAll("[alt],[title],[aria-label]")
    .flatMap((e) => ["alt", "title", "aria-label"].map((a) => e.getAttribute(a) ?? ""))
    .filter(Boolean);
  return [goc.textContent, ...thuocTinh].join("\n");
}

const thoat = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Giá trị xuất hiện như một cụm riêng (không dính chữ/số hai bên). */
export const coCum = (van: string, giaTri: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${thoat(giaTri)}([^\\p{L}\\p{N}]|$)`, "u").test(van);

/** Giá trị thông số đáng kiểm: có chữ số, không phải một chữ số đơn. */
export const giaTriDangKiem = (g: string) => /\d/.test(g) && g.length >= 2 && !/^\d$/.test(g);

/** Văn có chữ số bất kỳ (Codex R-01, 21/11): văn TẠO MỚI có số thì chờ người duyệt bỏ cờ — bộ dò đơn vị không bao giờ đủ. */
export function coChuSo(html: string | null | undefined): boolean {
  return /\d/.test(vanCuaHtml(html));
}

export function conSoLieuTrongVan(html: string | null | undefined): boolean {
  return SO_DON_VI.test(vanCuaHtml(html));
}

/**
 * Mọi số liệu tìm thấy trong văn: cụm số + đơn vị, dòng "nhãn: số", và chính các giá trị thông số chưa đối chiếu của
 * sản phẩm (bắt cả đơn vị lạ như "600 bước cảnh"). Dùng cho cờ duyệt, báo cáo CSV và fixture test — một nguồn duy nhất.
 */
export function soLieuTrongVan(html: string | null | undefined, thongSo: Pick<HangThongSo, "giaTri" | "trangThai">[] = []): string[] {
  const van = vanCuaHtml(html);
  const thap = sachChu(van).toLowerCase();
  const kq = new Set<string>();
  for (const m of van.matchAll(new RegExp(SO_DON_VI.source, "gi"))) kq.add(sachChu(m[0]));
  for (const m of van.matchAll(NHAN_SO)) kq.add(sachChu(m[0]));
  for (const h of thongSo) {
    if (h.trangThai === "da-doi-chieu") continue;
    const g = sachChu(h.giaTri).toLowerCase();
    if (giaTriDangKiem(g) && coCum(thap, g)) kq.add(sachChu(h.giaTri));
  }
  return [...kq];
}

/** Văn cần duyệt trước khi hiện cho khách. */
export function canDuyet(html: string | null | undefined, thongSo: Pick<HangThongSo, "giaTri" | "trangThai">[] = []): boolean {
  return soLieuTrongVan(html, thongSo).length > 0;
}
