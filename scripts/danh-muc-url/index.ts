/**
 * Danh mục URL cũ hợp nhất (T028) → du-lieu/url-cu.csv + du-lieu/bao-cao/danh-muc-url-tom-tat.md
 *   npm run danh-muc-url [-- --sitemap]    (--sitemap: tải thêm sitemap công khai của skv.lighting)
 *
 * Nguồn: du-lieu.json (permalink WordPress), báo cáo dọn dẹp v2, gsc.json (Search Console), dot1.json (đợt dọn 1 đã áp
 * trên web thật: 301 + 410), danh sách PDF. Mỗi URL một dòng: phân loại + đích/thực thể mong đợi + nguồn.
 * DỪNG với mã lỗi 2 nếu còn dòng chưa phân loại hoặc chuyển hướng chưa có đích đã duyệt (hiến pháp I).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { khoaTra } from "../../src/lib/chuanHoaUrl";
import { docBaoCao, type DongBaoCao } from "../nhap-wordpress/danhSachBo";

type PhanLoai = "giu" | "cap-nhat" | "go" | "gop" | "xoa-han" | "tep" | "chua-phan-loai";
type Dong = {
  khoa: string;
  url: string;
  phanLoai: PhanLoai;
  thucThe: string; // loai:wpId (trang giữ) — hoặc "" khi chuyển hướng
  den: string; // đích chuyển hướng (URL chuẩn) — hoặc ""
  luotNhap: number;
  nguon: Set<string>;
  vanDe: string[];
};

const GOC = process.cwd();
const NGUON = path.join(GOC, "du-lieu", "nguon");
const docJson = <T>(f: string): T => JSON.parse(readFileSync(path.join(NGUON, f), "utf8")) as T;
const khoaUrl = (u: string) => {
  try {
    return khoaTra(new URL(u).pathname);
  } catch {
    return null;
  }
};

type MucWp = { id: number; link?: string; source_url?: string; status?: string };
const wp = docJson<Record<string, MucWp[]>>("du-lieu.json");
const gsc = docJson<Record<string, [number, number]>>("gsc.json");
const dot1 = docJson<{ items: { loai: string; url: string; code: number; to: string }[] }>("dot1.json");
const baoCao: DongBaoCao[] = await docBaoCao(path.join(NGUON, "Bao-cao-don-dep-web-SKV-dep-v2.xlsx"));

const bang = new Map<string, Dong>();
function lay(khoa: string, url: string): Dong {
  let d = bang.get(khoa);
  if (!d) {
    d = { khoa, url, phanLoai: "chua-phan-loai", thucThe: "", den: "", luotNhap: 0, nguon: new Set(), vanDe: [] };
    bang.set(khoa, d);
  }
  return d;
}

// 1. Permalink WordPress → thực thể (mặc định: giữ)
const LOAI_WP: Record<string, string> = { posts: "bai-viet", pages: "trang", product: "san-pham", categories: "chuyen-muc", product_cat: "nhom-san-pham" };
for (const [nhom, loai] of Object.entries(LOAI_WP)) {
  for (const m of wp[nhom] ?? []) {
    if (!m.link) continue;
    const k = khoaUrl(m.link);
    if (k === null) continue;
    const d = lay(k, m.link);
    d.nguon.add(`wp:${nhom}`);
    if (d.thucThe && d.thucThe !== `${loai}:${m.id}`) d.vanDe.push(`slug trùng: ${d.thucThe} và ${loai}:${m.id}`);
    else d.thucThe = `${loai}:${m.id}`;
  }
}

// 2. Báo cáo dọn dẹp v2 → phân loại
for (const r of baoCao) {
  if (!r.khoa && r.loai !== "pdf") continue;
  const d = lay(r.khoa ?? "", r.url ?? "");
  d.nguon.add(`bao-cao:${r.sheet}#${r.dong}`);
  if (r.luotNhap) d.luotNhap = Math.max(d.luotNhap, r.luotNhap);
  if (r.loai === "pdf") {
    d.phanLoai = "tep";
    continue;
  }
  if (r.loai === "san-pham" && r.conBan === false) {
    d.phanLoai = "go"; // đích lấy từ dot1 ở bước 3
    continue;
  }
  switch (r.deXuat) {
    case "giu":
    case "cho-xac-nhan":
      d.phanLoai = "giu";
      break;
    case "cap-nhat":
      d.phanLoai = "cap-nhat";
      break;
    case "gop":
      d.phanLoai = "gop";
      d.vanDe.push("Gộp: báo cáo chưa ghi bài đích" + (r.sepDuyet ? "" : ", chưa có sếp duyệt"));
      break;
    case "go-301":
      d.phanLoai = "go";
      if (!r.sepDuyet) d.vanDe.push("Gỡ + 301: chưa có sếp duyệt");
      break;
  }
}

// 3. Đợt dọn 1 đã áp trên web thật (17/11): 301 có đích, 410 xóa hẳn — đây là quyết định đã thực hiện
for (const it of dot1.items) {
  const k = khoaUrl(it.url);
  if (k === null) continue;
  const d = lay(k, it.url);
  d.nguon.add("dot1");
  if (it.code === 410) {
    d.phanLoai = "xoa-han";
    d.den = "";
    d.vanDe = [];
  } else if (it.code === 301 && it.to) {
    const kd = khoaUrl(it.to);
    d.phanLoai = d.phanLoai === "gop" ? "gop" : "go";
    d.den = kd === null ? it.to : `/${kd}/`;
    d.vanDe = d.vanDe.filter((v) => !v.startsWith("Gỡ") && !v.startsWith("Gộp"));
  }
}

// 4. Search Console: URL có lượt nhấp mà chưa có trong các nguồn trên
for (const [url, [nhap]] of Object.entries(gsc)) {
  const k = khoaUrl(url);
  if (k === null) continue;
  const d = lay(k, url);
  d.nguon.add("gsc");
  d.luotNhap = Math.max(d.luotNhap, nhap);
  if (d.nguon.size === 1) d.vanDe.push("Chỉ có trong Search Console, không thấy trong WordPress/báo cáo");
}

// 5. (tùy chọn) sitemap công khai
if (process.argv.includes("--sitemap")) {
  const xmls = [new URL("https://skv.lighting/sitemap_index.xml")];
  const daXem = new Set<string>();
  while (xmls.length) {
    const u = xmls.shift()!;
    if (daXem.has(u.href)) continue;
    daXem.add(u.href);
    const t = await (await fetch(u, { headers: { "user-agent": "skv-kiem-ke-url/1.0" } })).text();
    for (const m of t.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const loc = m[1].trim();
      if (loc.endsWith(".xml")) xmls.push(new URL(loc));
      else {
        const k = khoaUrl(loc);
        if (k === null) continue;
        const d = lay(k, loc);
        d.nguon.add("sitemap");
      }
    }
  }
}

// Kiểm cuối: mục chưa phân loại / chuyển hướng thiếu đích
for (const d of bang.values()) {
  if (d.phanLoai === "chua-phan-loai" && d.thucThe) d.phanLoai = "giu"; // permalink WordPress không có trong báo cáo (trang tĩnh…) → giữ
  if ((d.phanLoai === "go" || d.phanLoai === "gop") && !d.den) d.vanDe.push("Chưa có đích 301");
  if (d.phanLoai === "chua-phan-loai") d.vanDe.push("Chưa phân loại");
}

// Xuất
const ra = path.join(GOC, "du-lieu");
mkdirSync(path.join(ra, "bao-cao"), { recursive: true });
const csv = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
const dong = [...bang.values()].sort((a, b) => b.luotNhap - a.luotNhap);
writeFileSync(
  path.join(ra, "url-cu.csv"),
  "﻿" + ["khoa,url,phan_loai,thuc_the,den,luot_nhap,nguon,van_de", ...dong.map((d) => [d.khoa, d.url, d.phanLoai, d.thucThe, d.den, d.luotNhap, [...d.nguon].join(" "), d.vanDe.join(" | ")].map(csv).join(","))].join("\n"),
);

const dem = (f: (d: Dong) => boolean) => dong.filter(f).length;
const coVanDe = dong.filter((d) => d.vanDe.length);
const nhomVanDe = new Map<string, Dong[]>();
for (const d of coVanDe) for (const v of d.vanDe) nhomVanDe.set(v.replace(/:.*$/, ""), [...(nhomVanDe.get(v.replace(/:.*$/, "")) ?? []), d]);
const md = [
  `# Danh mục URL cũ — tóm tắt (${new Date().toISOString().slice(0, 10)})`,
  "",
  `Tổng ${dong.length} URL. Giữ ${dem((d) => d.phanLoai === "giu")} · Cập nhật ${dem((d) => d.phanLoai === "cap-nhat")} · Gỡ ${dem((d) => d.phanLoai === "go")} · Gộp ${dem((d) => d.phanLoai === "gop")} · Xóa hẳn (410) ${dem((d) => d.phanLoai === "xoa-han")} · Tệp ${dem((d) => d.phanLoai === "tep")} · Chưa phân loại ${dem((d) => d.phanLoai === "chua-phan-loai")}`,
  "",
  `## Vấn đề cần quyết (${coVanDe.length} URL)`,
  "",
  ...[...nhomVanDe.entries()].map(([v, ds]) => `- **${v}**: ${ds.length} URL (tổng ${ds.reduce((s, d) => s + d.luotNhap, 0)} lượt nhấp). Ví dụ: ${ds.slice(0, 3).map((d) => `/${d.khoa}/`).join(", ")}`),
  "",
  "Chi tiết từng dòng: `du-lieu/url-cu.csv` (cột van_de).",
].join("\n");
writeFileSync(path.join(ra, "bao-cao", "danh-muc-url-tom-tat.md"), md);
console.log(md);

if (coVanDe.length) {
  console.error(`\nDỪNG: còn ${coVanDe.length} URL chưa đủ điều kiện (hiến pháp I). Xem du-lieu/url-cu.csv.`);
  process.exit(2);
}
