/**
 * Khung script nhập WordPress (T025).
 *   docker compose -f docker/dev.yml --profile nhap up -d mariadb-nhap
 *   npm run nhap:wp -- --dump du-lieu/nguon/skv-wp-2026-11-16.sql.gz            # nạp dump vào MariaDB tạm (1 lần)
 *   npm run nhap:wp -- --chi-dem                                                # đếm theo loại, so với báo cáo v2
 *   npm run nhap:wp -- --nhap thuong-hieu,nhom,san-pham[,da-soat,tai-lieu,chuyen-huong] [--gioi-han 20]   # nhập vào Payload
 *   npm run nhap:wp:so-sanh                                                     # (T070) hai lượt nhập có ghi trên bản sao DB
 *
 * Đọc từ bản sao DB WordPress (không gọi vào web đang chạy). Định danh khi nhập lại: wpId. Phần nhập từng loại
 * (thương hiệu, nhóm, sản phẩm, bài, trang, công trình, tài liệu) thêm ở Phase 3–5 (T037–T042, T064–T067).
 */
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync } from "node:fs";
import path from "node:path";
import { createGunzip } from "node:zlib";

import mysql from "mysql2/promise";

import { docBaoCao } from "./danhSachBo";

const GOC = process.cwd();
// `payload run` bỏ tham số → chay.mjs chuyển qua NHAP_ARGS.
const ARGV: string[] = process.env.NHAP_ARGS ? JSON.parse(process.env.NHAP_ARGS) : process.argv.slice(2);
const thamSo = (ten: string) => {
  const i = ARGV.indexOf(ten);
  return i > -1 ? ARGV[i + 1] : undefined;
};
const co = (ten: string) => ARGV.includes(ten);

export const KET_NOI = { host: "127.0.0.1", port: 3307, user: "wp", password: "wp-dev-only", database: "wp" };

/** Nạp dump .sql.gz vào MariaDB tạm qua `docker exec` (giải nén luồng, không ghi file trung gian). */
async function napDump(file: string) {
  if (!existsSync(file)) throw new Error(`Không thấy dump: ${file}`);
  console.log(`Nạp ${file} vào MariaDB tạm…`);
  const { spawn } = await import("node:child_process");
  const p = spawn("docker", ["exec", "-i", "skv-web-dev-mariadb-nhap-1", "mariadb", "-uwp", "-pwp-dev-only", "wp"], { stdio: ["pipe", "inherit", "inherit"] });
  const luong = file.endsWith(".gz") ? createReadStream(file).pipe(createGunzip()) : createReadStream(file);
  luong.pipe(p.stdin);
  await new Promise<void>((ok, loi) => p.on("close", (c) => (c === 0 ? ok() : loi(new Error(`mariadb thoát mã ${c}`)))));
  console.log("Đã nạp.");
}

/** Tiền tố bảng WordPress (wp_, skv_…) đọc từ danh sách bảng. */
export async function tienTo(db: mysql.Connection): Promise<string> {
  const [rows] = await db.query<mysql.RowDataPacket[]>("SHOW TABLES LIKE '%posts'");
  const ten = String(Object.values(rows[0] ?? {})[0] ?? "wp_posts");
  return ten.replace(/posts$/, "");
}

async function dem() {
  const db = await mysql.createConnection(KET_NOI);
  const p = await tienTo(db);
  const [rows] = await db.query<mysql.RowDataPacket[]>(
    `SELECT post_type, post_status, COUNT(*) n FROM ${p}posts WHERE post_type IN ('post','page','product','attachment') GROUP BY post_type, post_status ORDER BY post_type, n DESC`,
  );
  const [pdf] = await db.query<mysql.RowDataPacket[]>(`SELECT COUNT(*) n FROM ${p}posts WHERE post_type='attachment' AND post_mime_type='application/pdf'`);
  const [rm] = await db.query<mysql.RowDataPacket[]>(`SHOW TABLES LIKE '${p}rank_math_redirections'`);
  let soRankMath: number | string = "không có bảng";
  if (rm.length) {
    const [r] = await db.query<mysql.RowDataPacket[]>(`SELECT COUNT(*) n FROM ${p}rank_math_redirections WHERE status='active'`);
    soRankMath = Number(r[0].n);
  }
  await db.end();

  const bc = await docBaoCao(path.join(GOC, "du-lieu", "nguon", "Bao-cao-don-dep-web-SKV-dep-v2.xlsx"));
  const demBc = (f: (r: (typeof bc)[number]) => boolean) => bc.filter(f).length;

  console.log("\n== WordPress (bản sao) ==");
  console.table(rows.map((r) => ({ loai: r.post_type, trangThai: r.post_status, so: Number(r.n) })));
  console.log(`PDF đính kèm: ${pdf[0].n} · Chuyển hướng Rank Math đang bật: ${soRankMath}`);
  console.log("\n== Báo cáo dọn dẹp v2 ==");
  console.log(`Bài: Giữ ${demBc((r) => r.loai === "bai-viet" && r.deXuat === "giu")} · Cập nhật ${demBc((r) => r.loai === "bai-viet" && r.deXuat === "cap-nhat")} · Gộp ${demBc((r) => r.loai === "bai-viet" && r.deXuat === "gop")} · Gỡ ${demBc((r) => r.loai === "bai-viet" && r.deXuat === "go-301")}`);
  console.log(`Sản phẩm: còn bán ${demBc((r) => r.loai === "san-pham" && r.conBan !== false)} · ngừng bán ${demBc((r) => r.loai === "san-pham" && r.conBan === false)}`);
  console.log(`PDF giữ lại: ${demBc((r) => r.loai === "pdf")}`);
}

const nhap = thamSo("--nhap");
if (nhap) {
  const { default: config } = await import("@payload-config");
  const { getPayload } = await import("payload");
  const { moWp } = await import("./wp");
  const sp = await import("./sanPham");
  const payload = await getPayload({ config });
  const wp = await moWp();
  const tk: Record<string, number> = {};
  const buoc = nhap.split(",");
  const batDau = Date.now();
  if (buoc.includes("thuong-hieu")) await sp.nhapThuongHieu(payload, wp, tk, co("--ghi-de"));
  const ghiDe = co("--ghi-de"); // ghi lại nội dung đã có từ WordPress (vẫn giữ slug, xuất bản, tình trạng) — Codex P3-07
  if (buoc.includes("nhom")) await sp.nhapNhom(payload, wp, tk, ghiDe);
  if (buoc.includes("san-pham")) await sp.nhapSanPham(payload, wp, tk, thamSo("--gioi-han") ? Number(thamSo("--gioi-han")) : undefined, ghiDe);
  if (buoc.includes("da-soat")) await (await import("./thongSoDaSoat")).nhapThongSoDaSoat(payload, tk, ghiDe);
  if (buoc.includes("tai-lieu")) await (await import("./taiLieu")).nhapTaiLieu(payload, wp, tk);
  if (buoc.includes("chuyen-huong")) await (await import("./chuyenHuongSanPham")).nhapChuyenHuongSanPham(payload, tk);
  await wp.db.end();
  console.log(`\nĐã nhập trong ${Math.round((Date.now() - batDau) / 1000)} giây:`);
  console.table(tk);
  // Có lỗi hoặc xung đột → mã thoát 1 (Codex P3-06).
  const loi = Object.entries(tk).filter(([k, v]) => /loi|xung-dot/.test(k) && v > 0);
  process.exit(loi.length ? 1 : 0);
}

const dump = thamSo("--dump");
if (dump) await napDump(path.resolve(GOC, dump));
if (co("--chi-dem") || dump) await dem();
if (co("--so-sanh") || thamSo("--uploads")) {
  // Rà soát Codex SKV-23: chế độ chưa làm phải báo lỗi, không được thoát 0 như đã xong.
  console.error("CHƯA HỖ TRỢ: --so-sanh (T070) và --uploads (T042) làm ở Phase 3–5.");
  process.exit(2);
}
if (!dump && !co("--chi-dem") && !co("--so-sanh") && !nhap) {
  console.log("Dùng: --dump <file.sql.gz> | --chi-dem | --so-sanh");
}
void execFileSync;
