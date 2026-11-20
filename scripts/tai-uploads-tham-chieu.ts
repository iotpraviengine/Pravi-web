/**
 * Tải các tệp /wp-content/uploads/ mà bài, trang, công trình (nội dung) và ảnh đại diện bài THAM CHIẾU nhưng máy chưa có
 * (Codex P5-03; người dùng duyệt 20/11 "Tải đúng tệp được dùng", ~0,5 GB). Nguồn: https://skv.lighting (HTTP GET).
 *   npx tsx scripts/tai-uploads-tham-chieu.ts [--thu]      (--thu: chỉ đếm)
 * - Trích tài nguyên bằng src/lib/taiNguyenHtml.ts (cùng quy tắc với bộ nhập và trình quét — Codex P5-17).
 * - Danh sách 404 BỀN (du-lieu/nguon/tep-404-web-cu.json — Codex P5-15): lượt sau chỉ thêm mục mới; mục cũ được kiểm lại
 *   (kể cả khi bộ nhập đã gỡ tham chiếu khỏi HTML) và chỉ bỏ khi web cũ trả tệp.
 * - Ngân sách byte CHUNG cho mọi luồng, giữ chỗ theo Content-Length trước khi tải; vượt → dừng, mã thoát 1.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import nextEnv from "@next/env";
import pg from "pg";

import { trichTaiNguyen } from "../src/lib/taiNguyenHtml";
import { TEP_404 } from "./nhap-wordpress/tepHong";

nextEnv.loadEnvConfig(process.cwd());
// TAI_GOC / TAI_GIOI_HAN_MB chỉ để thử trên máy (máy chủ giả, ngân sách nhỏ); mặc định là web cũ và 800 MB.
const GOC = process.env.TAI_GOC ?? "https://skv.lighting";
const THU_MUC = path.resolve(process.env.UPLOADS_DIR ?? "du-lieu/uploads");
const GIOI_HAN = Number(process.env.TAI_GIOI_HAN_MB ?? 800) * 1048576;
const THU = process.argv.includes("--thu");
const tepCuc = (d: string) => path.join(THU_MUC, d.replace("/wp-content/uploads/", ""));

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const ds = new Set<string>();
for (const bang of ["bai_viet", "trang", "cong_trinh"]) {
  const r = await db.query(`SELECT noi_dung FROM ${bang} WHERE _status='published' AND deleted_at IS NULL`);
  for (const { noi_dung } of r.rows as { noi_dung: string | null }[]) for (const d of trichTaiNguyen(noi_dung ?? "")) ds.add(d);
}
const anh = await db.query("SELECT m.duong_dan_cu d FROM media m JOIN bai_viet b ON b.anh_dai_dien_id = m.id WHERE m.duong_dan_cu LIKE '/wp-content/uploads/%'");
for (const { d } of anh.rows as { d: string }[]) ds.add(d);
await db.end();

const cu404 = new Set<string>(existsSync(TEP_404) ? (JSON.parse(readFileSync(TEP_404, "utf8")) as { duong: string[] }).duong : []);
// Mục 404 cũ luôn được kiểm lại, kể cả khi HTML đã không còn tham chiếu (bộ nhập gỡ) — không mất danh sách (P5-15).
const thieu = [...new Set([...ds, ...cu404])].filter((d) => !existsSync(tepCuc(d)));
console.log(`Tham chiếu ${ds.size} tệp; 404 đã biết ${cu404.size}; cần tải/kiểm ${thieu.length}.`);
if (THU) process.exit(0);

let daDung = 0; // byte đã tải + đã giữ chỗ (chung mọi luồng)
let vuot = false;
let ok = 0;
const moi404 = new Set<string>();
const loi: string[] = [];
let i = 0;
async function tho() {
  while (i < thieu.length && !vuot) {
    const d = thieu[i++];
    try {
      const r = await fetch(GOC + encodeURI(d), { headers: { "user-agent": "Mozilla/5.0 (skv-di-chuyen-noi-dung)" } });
      if (r.status === 404) {
        moi404.add(d);
        await r.body?.cancel();
        continue;
      }
      if (!r.ok) {
        loi.push(`${r.status} ${d}`);
        await r.body?.cancel();
        continue;
      }
      // Giữ chỗ theo Content-Length (nếu có), rồi đếm từng khối khi đọc: vượt ngân sách chung → hủy, KHÔNG ghi tệp (Codex P5-15).
      const dai = Number(r.headers.get("content-length") ?? 0);
      if (daDung + dai > GIOI_HAN) {
        vuot = true;
        await r.body?.cancel();
        return;
      }
      daDung += dai;
      const khoi: Uint8Array[] = [];
      let doc = 0;
      const rd = r.body!.getReader();
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        doc += value.length;
        if (doc > dai) daDung += value.length - Math.max(0, dai - (doc - value.length)); // phần vượt Content-Length khai báo
        if (daDung > GIOI_HAN) break;
        khoi.push(value);
      }
      if (daDung > GIOI_HAN) {
        vuot = true;
        await rd.cancel();
        return;
      }
      daDung -= Math.max(0, dai - doc); // trả lại phần giữ chỗ chưa dùng
      const b = Buffer.concat(khoi);
      mkdirSync(path.dirname(tepCuc(d)), { recursive: true });
      writeFileSync(tepCuc(d), b);
      if (++ok % 250 === 0) console.log(`… ${ok}/${thieu.length} (${(daDung / 1048576).toFixed(0)} MB)`);
    } catch (e) {
      loi.push(`${(e as Error).message} ${d}`);
    }
  }
}
await Promise.all(Array.from({ length: 4 }, tho));

// Danh sách 404 bền: giữ mục cũ trừ khi lượt này tải được; thêm mục mới. Mục chưa kiểm tới (dừng giữa chừng) vẫn giữ.
const conLai = [...cu404].filter((d) => !existsSync(tepCuc(d)));
const tong404 = [...new Set([...conLai, ...moi404])].sort();
mkdirSync(path.dirname(TEP_404), { recursive: true });
writeFileSync(TEP_404, `${JSON.stringify({ ghiChu: "Tệp skv.lighting trả 404 (hỏng sẵn trên web cũ) — scripts/tai-uploads-tham-chieu.ts", duong: tong404 }, null, 1)}\n`, "utf8");
const bc = path.resolve("du-lieu/bao-cao/tai-uploads.csv");
mkdirSync(path.dirname(bc), { recursive: true });
writeFileSync(bc, `﻿loai,duong_dan\n${[...tong404.map((d) => `404-tren-web-cu,"${d}"`), ...loi.map((l) => `loi,"${l.replace(/"/g, "'")}"`)].join("\n")}\n`, "utf8");
console.log(`Tải ${ok} tệp, ${(daDung / 1048576).toFixed(1)} MB. 404 trên web cũ: ${tong404.length} (mới ${moi404.size}). Lỗi khác: ${loi.length}.`);
if (vuot) {
  console.error(`DỪNG: chạm giới hạn ${GIOI_HAN / 1048576} MB — chưa tải hết.`);
  process.exit(1);
}
process.exit(loi.length ? 1 : 0);
