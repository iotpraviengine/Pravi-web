/**
 * Quét danh mục URL cũ (T029) — contracts/duong-dan.md "Bảo đảm".
 *   npm run quet:url -- --danh-sach du-lieu/url-cu.csv --goc http://localhost:8080 --moi-truong thu [--kiem-tuyen-co-dinh] [--kiem-tai-nguyen] [--chi giu,go]
 *     [--pham-vi san-pham]   (chỉ phần sản phẩm + nhóm + PDF + đường dẫn trỏ về chúng — T047)
 *     [--pham-vi bai-viet]   (bài, chuyên mục, trang, công trình, tuyến /tin-tuc/ /cong-trinh/ và trang chủ, bài 410,
 *                             đường dẫn không thực thể trỏ về chúng — T071)
 * Không theo chuyển hướng. Kiểm: mã, Location, đúng một bước (đích trả 200), thực thể (skv:id), canonical, noindex
 * (thu: phải có; chinh: không được có), biến thể chữ hoa/thiếu "/"/utm cho 50 URL ngẫu nhiên.
 * Xuất du-lieu/bao-cao/quet-url.csv; mã thoát 1 nếu có dòng lỗi.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

import { trichTaiNguyen } from "../../src/lib/taiNguyenHtml";
import { laTuyenDanhRieng } from "../../src/lib/tuyenDanhRieng";

const thamSo = (ten: string, macDinh?: string) => {
  const i = process.argv.indexOf(ten);
  return i > -1 ? process.argv[i + 1] : macDinh;
};
const DS = thamSo("--danh-sach", "du-lieu/url-cu.csv")!;
const GOC = thamSo("--goc", "http://localhost:8080")!.replace(/\/$/, "");
const MOI_TRUONG = thamSo("--moi-truong", "thu") as "thu" | "chinh";
const CHI = thamSo("--chi")?.split(",");
const KIEM_TUYEN = process.argv.includes("--kiem-tuyen-co-dinh");
// Codex P5-03: GET mọi ảnh/PDF /wp-content/uploads/ mà trang được giữ tham chiếu (src/href) — trang 200 mà tài nguyên 404 là lỗi.
const KIEM_TAI_NGUYEN = process.argv.includes("--kiem-tai-nguyen");
const maTaiNguyen = new Map<string, number>();
const hongTheSp = new Set<string>();
async function maCua(d: string): Promise<number> {
  if (!maTaiNguyen.has(d)) {
    const r = await fetch(GOC + encodeURI(d), { method: "HEAD", redirect: "manual" }).catch(() => null);
    maTaiNguyen.set(d, r?.status ?? 0);
  }
  return maTaiNguyen.get(d)!;
}
/**
 * Nội dung bài/trang (mọi <article>) là phạm vi lỗi; phần ngoài <article> (thẻ "Sản phẩm liên quan" — dữ liệu sản phẩm, thuộc
 * thư mục uploads đầy đủ chưa duyệt tải) chỉ ĐẾM riêng để báo cáo (Codex P5-17). Trích bằng src/lib/taiNguyenHtml.ts — cùng
 * quy tắc với trình tải và bộ nhập (src, href, srcset, poster, data-src, URL tuyệt đối, bỏ query/fragment).
 */
async function kiemTaiNguyen(trangHtml: string): Promise<string[]> {
  const bai = [...trangHtml.matchAll(/<article[\s\S]*?<\/article>/g)].map((m) => m[0]).join("\n");
  const ngoai = trangHtml.replace(/<article[\s\S]*?<\/article>/g, "");
  const hong: string[] = [];
  for (const d of trichTaiNguyen(bai)) if ((await maCua(d)) !== 200) hong.push(d);
  for (const d of trichTaiNguyen(ngoai)) if ((await maCua(d)) !== 200) hongTheSp.add(d);
  return hong;
}

function docCsv(file: string): Record<string, string>[] {
  const t = readFileSync(file, "utf8").replace(/^﻿/, "");
  const dong: string[][] = [];
  let o = "", hang: string[] = [], trongNgoac = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (trongNgoac) {
      if (c === '"' && t[i + 1] === '"') { o += '"'; i++; }
      else if (c === '"') trongNgoac = false;
      else o += c;
    } else if (c === '"') trongNgoac = true;
    else if (c === ",") { hang.push(o); o = ""; }
    else if (c === "\n") { hang.push(o); dong.push(hang); hang = []; o = ""; }
    else if (c !== "\r") o += c;
  }
  if (o || hang.length) { hang.push(o); dong.push(hang); }
  const [dau, ...con] = dong;
  return con.filter((h) => h.length > 1).map((h) => Object.fromEntries(dau.map((k, j) => [k, h[j] ?? ""])));
}

type KetQua = { url: string; mong: string; ma: number; den: string; loi: string };

async function goi(u: string) {
  const r = await fetch(u, { redirect: "manual", headers: { "user-agent": "skv-quet-url/1.0" } });
  const html = r.status === 200 && (r.headers.get("content-type") ?? "").includes("html") ? await r.text() : "";
  return { ma: r.status, location: r.headers.get("location"), html, robots: r.headers.get("x-robots-tag") ?? "" };
}
const thuocTinh = (html: string, ten: string) => html.match(new RegExp(`<meta[^>]+name="${ten}"[^>]+content="([^"]*)"`, "i"))?.[1] ?? null;
const canonical = (html: string) => html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]*)"/i)?.[1] ?? null;
const duongDan = (u: string | null) => (u ? new URL(u, GOC).pathname + new URL(u, GOC).search : "");

// --pham-vi san-pham (T047): dòng có thực thể sản phẩm/nhóm, PDF, và alias KHÔNG thực thể có đích là trang sản phẩm/nhóm
// (Codex P3-06). Bài viết gộp vào trang nhóm thuộc bước nhập bài (T065), quét ở phạm vi đó.
const PHAM_VI = thamSo("--pham-vi");
const tatCa = docCsv(path.resolve(DS));
const thucTheTheoKhoa = new Map(tatCa.map((d) => [d.khoa, d.thuc_the]));
const laSanPham = (tt?: string) => /^(san-pham|nhom-san-pham):|^tuyen-co-dinh:san-pham$/.test(tt ?? ""); // /san-pham/ dựng ở T100
const laBaiTrang = (tt?: string) => /^(bai-viet|chuyen-muc|trang|cong-trinh):|^tuyen-co-dinh:(tin-tuc|cong-trinh|trang-chu)$/.test(tt ?? "");
const khoaDen = (den: string) => den.replace(/^https?:\/\/[^/]+/, "").replace(/^\/+|\/+$/g, "");
const trongPhamVi = (d: Record<string, string>) => {
  if (PHAM_VI === "san-pham")
    return laSanPham(d.thuc_the) || (d.phan_loai === "tep" && /\.pdf$/i.test(d.khoa)) || (!d.thuc_the && Boolean(d.den) && laSanPham(thucTheTheoKhoa.get(khoaDen(d.den))));
  if (PHAM_VI === "bai-viet")
    return laBaiTrang(d.thuc_the) || (!d.thuc_the && Boolean(d.den) && laBaiTrang(thucTheTheoKhoa.get(khoaDen(d.den))));
  return true;
};
const ds = tatCa.filter((d) => (!CHI || CHI.includes(d.phan_loai)) && trongPhamVi(d));
const kq: KetQua[] = [];
let i = 0;
for (const d of ds) {
  if (++i % 100 === 0) console.log(`… ${i}/${ds.length}`);
  const duong = d.phan_loai === "tep" ? new URL(d.url).pathname : d.khoa === "" ? "/" : `/${d.khoa}/`;
  const r = await goi(GOC + duong);
  const loi: string[] = [];
  let mong = "";
  if (d.phan_loai === "giu" || d.phan_loai === "cap-nhat") {
    mong = `200 ${d.thuc_the}`;
    if (r.ma !== 200) loi.push(`mã ${r.ma}`);
    else {
      // Rà soát Codex SKV-21: định danh phải KHỚP CHÍNH XÁC (loai:wpId), canonical bắt buộc, cùng origin, so sau NFC.
      const id = thuocTinh(r.html, "skv:id");
      if (id !== d.thuc_the) loi.push(`thực thể ${id ?? "(thiếu skv:id)"} ≠ ${d.thuc_the}`);
      const can = canonical(r.html);
      if (!can) loi.push("thiếu canonical");
      else {
        const cu = new URL(can);
        if (cu.origin !== new URL(GOC).origin && MOI_TRUONG === "chinh") loi.push(`canonical khác origin ${cu.origin}`);
        if (decodeURIComponent(cu.pathname).normalize("NFC") !== decodeURIComponent(duong).normalize("NFC") || cu.search) loi.push(`canonical ${can}`);
      }
      const noindex = /noindex/i.test(thuocTinh(r.html, "robots") ?? "") || /noindex/i.test(r.robots);
      if (MOI_TRUONG === "thu" && !noindex) loi.push("thiếu noindex ở môi trường thử");
      if (MOI_TRUONG === "chinh" && noindex) loi.push("còn noindex");
      if (KIEM_TAI_NGUYEN) {
        const hong = await kiemTaiNguyen(r.html);
        if (hong.length) loi.push(`tài nguyên hỏng ${hong.length}: ${hong.slice(0, 3).join(" ")}${hong.length > 3 ? " …" : ""}`);
      }
    }
  } else if (d.phan_loai === "go" || d.phan_loai === "gop") {
    mong = `301 ${d.den}`;
    if (r.ma !== 301) loi.push(`mã ${r.ma}`);
    else if (duongDan(r.location) !== d.den) loi.push(`đích ${duongDan(r.location)}`);
    else {
      const r2 = await goi(new URL(r.location!, GOC).href);
      if (r2.ma !== 200) loi.push(`đích trả ${r2.ma} (chuỗi hoặc lỗi)`);
    }
  } else if (d.phan_loai === "xoa-han") {
    mong = "410";
    if (r.ma !== 410) loi.push(`mã ${r.ma}`);
  } else if (d.phan_loai === "tep") {
    mong = "200 tệp";
    if (r.ma !== 200) loi.push(`mã ${r.ma}`);
  } else {
    mong = "?";
    loi.push("chưa phân loại");
  }
  // Tuyến cố định kế nhiệm đã duyệt (thực thể `tuyen-co-dinh:*`, quyet-dinh.json) được phép trùng tuyến dành riêng.
  if (KIEM_TUYEN && (d.phan_loai === "giu" || d.phan_loai === "cap-nhat") && laTuyenDanhRieng(d.khoa) && !d.thuc_the.startsWith("tuyen-co-dinh:"))
    loi.push("trùng tuyến dành riêng");
  kq.push({ url: duong, mong, ma: r.ma, den: duongDan(r.location), loi: loi.join("; ") });
}

// Biến thể của 50 URL giữ ngẫu nhiên
const giu = ds.filter((d) => d.phan_loai === "giu" && d.khoa).sort(() => Math.random() - 0.5).slice(0, 50);
for (const d of giu) {
  const chuan = `/${d.khoa}/`;
  for (const [ten, bienThe, mongMa] of [
    ["chữ hoa", `/${d.khoa.toUpperCase()}/`, 301],
    ["thiếu /", `/${d.khoa}`, 301],
    ["utm", `${chuan}?utm_source=quet`, 200],
  ] as const) {
    const r = await goi(GOC + encodeURI(bienThe));
    const loi: string[] = [];
    if (r.ma !== mongMa) loi.push(`mã ${r.ma}`);
    if (mongMa === 301 && new URL(r.location ?? "/", GOC).pathname !== chuan) loi.push(`đích ${duongDan(r.location)}`);
    kq.push({ url: bienThe, mong: `${mongMa} (${ten})`, ma: r.ma, den: duongDan(r.location), loi: loi.join("; ") });
  }
}

mkdirSync("du-lieu/bao-cao", { recursive: true });
const csv = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
writeFileSync("du-lieu/bao-cao/quet-url.csv", "﻿" + ["url,mong,ma,den,loi", ...kq.map((k) => [k.url, k.mong, k.ma, k.den, k.loi].map(csv).join(","))].join("\n"));
const hong = kq.filter((k) => k.loi);
console.log(`\nĐã quét ${kq.length} URL (${MOI_TRUONG}). Đạt ${kq.length - hong.length} · Lỗi ${hong.length}. Chi tiết: du-lieu/bao-cao/quet-url.csv`);
if (KIEM_TAI_NGUYEN) console.log(`Tài nguyên ngoài nội dung bài (thẻ sản phẩm liên quan — dữ liệu sản phẩm, chờ chép uploads đầy đủ): ${hongTheSp.size} tệp chưa có (không tính lỗi).`);
for (const h of hong.slice(0, 15)) console.log(`  ✗ ${h.url} — mong ${h.mong}: ${h.loi}`);
process.exit(hong.length ? 1 : 0);
