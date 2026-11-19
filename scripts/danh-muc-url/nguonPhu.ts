/**
 * Nguồn bắt buộc của danh mục URL (rà soát Codex SKV-20): bản chụp sitemap và quy tắc Rank Math, LƯU THEO NGÀY trong
 * du-lieu/nguon/ để lần chạy sau dùng đúng mốc (không lấy bản đang chạy một cách ngầm định).
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import mysql from "mysql2/promise";

const NGUON = path.join(process.cwd(), "du-lieu", "nguon");
const homNay = () => new Date().toISOString().slice(0, 10);
const banMoiNhat = (tienTo: string) =>
  readdirSync(NGUON).filter((f) => f.startsWith(tienTo)).sort().pop();

/** Tải sitemap công khai và lưu `sitemap-YYYY-MM-DD.txt` (mỗi dòng một URL). */
export async function chupSitemap(): Promise<string> {
  const urls: string[] = [];
  const hang = [new URL("https://skv.lighting/sitemap_index.xml")];
  const daXem = new Set<string>();
  while (hang.length) {
    const u = hang.shift()!;
    if (daXem.has(u.href)) continue;
    daXem.add(u.href);
    const t = await (await fetch(u, { headers: { "user-agent": "skv-kiem-ke-url/1.0" }, signal: AbortSignal.timeout(20_000) })).text();
    for (const m of t.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const loc = m[1].trim().replace(/&amp;/g, "&");
      if (/\.xml(\?|$)/.test(loc)) hang.push(new URL(loc));
      else urls.push(loc);
    }
  }
  const file = `sitemap-${homNay()}.txt`;
  writeFileSync(path.join(NGUON, file), urls.join("\n"));
  return file;
}

/** URL trong bản chụp sitemap mới nhất; null nếu chưa có bản chụp nào. */
export function docSitemap(): { file: string; urls: string[] } | null {
  const f = banMoiNhat("sitemap-");
  return f ? { file: f, urls: readFileSync(path.join(NGUON, f), "utf8").split("\n").filter(Boolean) } : null;
}

export type QuyTacRankMath = { id: number; mau: string; soSanh: string; den: string; ma: number };

/** Đọc quy tắc Rank Math đang bật từ bản sao DB WordPress (MariaDB tạm) và lưu `rank-math-YYYY-MM-DD.json`. */
export async function chupRankMath(): Promise<string | null> {
  let db: mysql.Connection;
  try {
    db = await mysql.createConnection({ host: "127.0.0.1", port: 3307, user: "wp", password: "wp-dev-only", database: "wp", connectTimeout: 3000 });
  } catch {
    return null;
  }
  const [bang] = await db.query<mysql.RowDataPacket[]>("SHOW TABLES LIKE '%rank_math_redirections'");
  const ten = String(Object.values(bang[0] ?? {})[0] ?? "");
  if (!ten) {
    await db.end();
    return null;
  }
  const [rows] = await db.query<mysql.RowDataPacket[]>(`SELECT id, sources, url_to, header_code FROM \`${ten}\` WHERE status='active'`);
  await db.end();
  const quyTac: QuyTacRankMath[] = [];
  for (const r of rows) {
    // sources là mảng PHP tuần tự hóa: a:N:{i:0;a:3:{s:6:"ignore";…;s:7:"pattern";s:L:"…";s:10:"comparison";s:L:"exact";}…}
    for (const m of String(r.sources).matchAll(/s:7:"pattern";s:\d+:"([^"]*)";s:10:"comparison";s:\d+:"([^"]*)"/g)) {
      quyTac.push({ id: Number(r.id), mau: m[1], soSanh: m[2], den: String(r.url_to), ma: Number(r.header_code) });
    }
  }
  const file = `rank-math-${homNay()}.json`;
  writeFileSync(path.join(NGUON, file), JSON.stringify(quyTac, null, 1));
  return file;
}

export function docRankMath(): { file: string; quyTac: QuyTacRankMath[] } | null {
  const f = banMoiNhat("rank-math-");
  return f && existsSync(path.join(NGUON, f)) ? { file: f, quyTac: JSON.parse(readFileSync(path.join(NGUON, f), "utf8")) } : null;
}
