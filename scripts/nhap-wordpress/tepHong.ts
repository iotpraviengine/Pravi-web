/**
 * Tệp đã hỏng SẴN trên web cũ (skv.lighting trả 404 khi tải) — Codex P5-03, P5-15.
 * Danh sách BỀN qua các lượt: `du-lieu/nguon/tep-404-web-cu.json` (scripts/tai-uploads-tham-chieu.ts chỉ THÊM mục mới và
 * chỉ bỏ một mục khi kiểm lại thấy tệp đã có trên web cũ). Bộ nhập dùng danh sách này để: bỏ <img> trỏ tới tệp hỏng, bỏ
 * ứng viên srcset hỏng, gỡ <a> nhưng giữ chữ, không gắn làm ảnh đại diện. Ghi lại trong html.csv.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { duongTaiNguyen } from "../../src/lib/taiNguyenHtml";

export const TEP_404 = path.resolve("du-lieu/nguon/tep-404-web-cu.json");

let bo: Set<string> | null = null;

export function tepHongTrenWebCu(): Set<string> {
  if (bo) return bo;
  bo = new Set(existsSync(TEP_404) ? (JSON.parse(readFileSync(TEP_404, "utf8")) as { duong: string[] }).duong : []);
  return bo;
}

/** Trả HTML đã bỏ tham chiếu hỏng và danh sách tệp đã bỏ. */
export function boTepHong(html: string): { html: string; daBo: string[] } {
  const hong = tepHongTrenWebCu();
  if (!hong.size) return { html, daBo: [] };
  const daBo = new Set<string>();
  const laHong = (u: string) => {
    const d = duongTaiNguyen(u);
    if (d && hong.has(d)) {
      daBo.add(d);
      return true;
    }
    return false;
  };
  // Ứng viên srcset hỏng: bỏ riêng ứng viên đó (ảnh vẫn hiện bằng src/ứng viên còn lại).
  let s = html.replace(/(\s(?:srcset|data-srcset)\s*=\s*")([^"]*)(")/gi, (_m, dau: string, v: string, cuoi: string) => {
    const con = v
      .split(",")
      .map((x) => x.trim())
      .filter((x) => x && !laHong(x.split(/\s+/)[0]));
    return con.length ? `${dau}${con.join(", ")}${cuoi}` : "";
  });
  s = s.replace(/<img\b[^>]*>/gi, (m) => {
    const src = m.match(/\ssrc\s*=\s*"([^"]*)"/i)?.[1];
    return src && laHong(src) ? "" : m;
  });
  s = s.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (m, thuoc: string, ben: string) => {
    const href = thuoc.match(/\shref\s*=\s*"([^"]*)"/i)?.[1];
    return href && laHong(href) ? ben : m;
  });
  return { html: s, daBo: [...daBo] };
}
