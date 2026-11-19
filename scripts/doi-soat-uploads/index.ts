/**
 * Đối soát tệp WordPress (T030) — research 5.
 *   npm run doi-soat-uploads -- --nguon <thư mục wp-content/uploads gốc> [--goc http://localhost:8080] [--chep]
 * 1. Kiểm kê thư mục gốc (đường dẫn, kích thước, sha256).
 * 2. --chep: chép sang du-lieu/uploads (giữ nguyên cấu trúc) nếu chưa có hoặc khác checksum.
 * 3. Gọi qua Caddy: 53 PDF trong báo cáo v2 + mọi ảnh được nội dung tham chiếu (từ du-lieu.json media) phải 200,
 *    đúng Content-Type, và với PDF đúng sha256 so với tệp gốc.
 * Xuất du-lieu/bao-cao/uploads.csv; mã thoát 1 nếu thiếu/sai.
 * Còn thiếu (SKV-22, làm khi có nội dung nhập ở Phase 3): trích tham chiếu ảnh từ HTML bài/sản phẩm (cả srcset) và băm
 * mọi tệp trong phạm vi qua Caddy, không chỉ PDF.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

import { docBaoCao } from "../nhap-wordpress/danhSachBo";

const thamSo = (ten: string, macDinh?: string) => {
  const i = process.argv.indexOf(ten);
  return i > -1 ? process.argv[i + 1] : macDinh;
};
const NGUON = thamSo("--nguon");
const GOC = thamSo("--goc", "http://localhost:8080")!.replace(/\/$/, "");
const DICH = path.resolve("du-lieu/uploads");
const sha = (buf: Buffer) => createHash("sha256").update(buf).digest("hex");

if (!NGUON || !existsSync(NGUON)) {
  console.error("Thiếu --nguon <thư mục wp-content/uploads>. Thư mục ảnh (~5 GB) chưa có trên máy — xem docs/dau-vao.md mục 3.");
  process.exit(2);
}

// 1. Kiểm kê
type Tep = { rel: string; kichThuoc: number; sha256?: string };
const kiemKe: Tep[] = [];
(function duyet(thuMuc: string) {
  for (const t of readdirSync(thuMuc, { withFileTypes: true })) {
    const p = path.join(thuMuc, t.name);
    if (t.isDirectory()) duyet(p);
    else kiemKe.push({ rel: path.relative(NGUON, p).split(path.sep).join("/"), kichThuoc: statSync(p).size });
  }
})(NGUON);
console.log(`Kiểm kê: ${kiemKe.length} tệp, ${(kiemKe.reduce((s, t) => s + t.kichThuoc, 0) / 1e9).toFixed(2)} GB`);

// 2. Chép
if (process.argv.includes("--chep")) {
  let chep = 0;
  for (const t of kiemKe) {
    const a = path.join(NGUON, t.rel), b = path.join(DICH, t.rel);
    // SKV-22: so cả sha256, không chỉ kích thước (tệp hỏng cùng kích thước vẫn bị chép lại).
    if (existsSync(b) && statSync(b).size === t.kichThuoc && sha(readFileSync(b)) === sha(readFileSync(a))) continue;
    mkdirSync(path.dirname(b), { recursive: true });
    copyFileSync(a, b);
    chep++;
  }
  console.log(`Đã chép ${chep} tệp vào du-lieu/uploads`);
}

// 3. Đối soát qua Caddy
const bc = await docBaoCao(path.resolve("du-lieu/nguon/Bao-cao-don-dep-web-SKV-dep-v2.xlsx"));
const pdf = bc.filter((r) => r.loai === "pdf" && r.url).map((r) => new URL(r.url!).pathname);
const media = (JSON.parse(readFileSync("du-lieu/nguon/du-lieu.json", "utf8")).media as { source_url: string }[]).map((m) => new URL(m.source_url).pathname);
const canKiem = [...new Set([...pdf, ...media])];
type Dong = { duong: string; ma: number; loai: string; loi: string };
const kq: Dong[] = [];
for (const duong of canKiem) {
  // Codex lượt 3, mục 6: GET trực tiếp (không theo chuyển hướng), băm byte nhận qua Caddy so với tệp gốc; thiếu tệp gốc là lỗi.
  const r = await fetch(GOC + duong, { redirect: "manual" });
  const loi: string[] = [];
  const ct = r.headers.get("content-type") ?? "";
  if (r.status !== 200) loi.push(`mã ${r.status}`);
  const duoi = duong.split(".").pop()?.toLowerCase() ?? "";
  const mong = duoi === "pdf" ? "application/pdf" : /^(jpe?g|png|gif|webp|svg|avif|ico)$/.test(duoi) ? "image/" : /^(mp4|webm|mov)$/.test(duoi) ? "video/" : "";
  if (r.status === 200 && mong && !ct.startsWith(mong)) loi.push(`Content-Type ${ct} (mong ${mong})`);
  const goc = path.join(NGUON, decodeURIComponent(duong.replace(/^\/wp-content\/uploads\//, "")));
  if (!existsSync(goc)) loi.push("thiếu tệp gốc trong thư mục nguồn");
  else if (r.status === 200 && sha(Buffer.from(await r.arrayBuffer())) !== sha(readFileSync(goc))) loi.push("sai sha256");
  kq.push({ duong, ma: r.status, loai: ct, loi: loi.join("; ") });
}mkdirSync("du-lieu/bao-cao", { recursive: true });
const csv = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
writeFileSync("du-lieu/bao-cao/uploads.csv", "﻿" + ["duong_dan,ma,content_type,loi", ...kq.map((k) => [k.duong, k.ma, k.loai, k.loi].map(csv).join(","))].join("\n"));
const hong = kq.filter((k) => k.loi);
const hongPdf = hong.filter((k) => pdf.includes(k.duong));
console.log(`Đối soát ${kq.length} tệp: lỗi ${hong.length} (PDF trong báo cáo lỗi ${hongPdf.length}/${pdf.length}). Chi tiết du-lieu/bao-cao/uploads.csv`);
process.exit(hong.length ? 1 : 0);
