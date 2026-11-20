/**
 * Khung script nhập WordPress (T025).
 *   docker compose -f docker/dev.yml --profile nhap up -d mariadb-nhap
 *   npm run nhap:wp -- --dump du-lieu/nguon/skv-wp-2026-11-16.sql.gz            # nạp dump vào MariaDB tạm (1 lần)
 *   npm run nhap:wp -- --chi-dem                                                # đếm theo loại, so với báo cáo v2
 *   npm run nhap:wp -- --nhap thuong-hieu,nhom,san-pham[,da-soat,tai-lieu,chuyen-huong] [--gioi-han 20]   # nhập vào Payload
 *   npm run nhap:wp -- --nhap chuyen-muc,trang,bai-viet,cong-trinh,chuyen-huong-bai,tai-lieu-bai           # Phase 5 (T064–T067)
 *   npm run nhap:wp -- --nhap suon                                              # FR-018: cây nhóm theo sườn (sau nhom,san-pham)
 *   npm run nhap:wp:so-sanh -- --nhap <các bước>                                # (T070) chạy các bước HAI lượt, so từng bản ghi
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
  // Codex P5-11: mục WordPress vừa đặt mật khẩu mà đang công khai ở web mới → dừng TRƯỚC mọi lần ghi.
  const boNoiDung = (["trang", "bai-viet"] as const).filter((b) => buoc.includes(b));
  if (boNoiDung.length) await (await import("./baiViet")).chanNeuCoMatKhauDaCongKhai(payload, wp, [...boNoiDung]);
  if (buoc.includes("thuong-hieu")) await sp.nhapThuongHieu(payload, wp, tk, co("--ghi-de"));
  const ghiDe = co("--ghi-de"); // ghi lại nội dung đã có từ WordPress (vẫn giữ slug, xuất bản, tình trạng) — Codex P3-07
  if (buoc.includes("nhom")) await sp.nhapNhom(payload, wp, tk, ghiDe);
  if (buoc.includes("san-pham")) await sp.nhapSanPham(payload, wp, tk, thamSo("--gioi-han") ? Number(thamSo("--gioi-han")) : undefined, ghiDe);
  if (buoc.includes("da-soat")) await (await import("./thongSoDaSoat")).nhapThongSoDaSoat(payload, tk, ghiDe);
  if (buoc.includes("tai-lieu")) await (await import("./taiLieu")).nhapTaiLieu(payload, wp, tk);
  if (buoc.includes("chuyen-huong")) await (await import("./chuyenHuongSanPham")).nhapChuyenHuongSanPham(payload, tk);
  // FR-018: cây nhóm + nhóm chính theo sườn (sau nhom, san-pham). `--ghi-de` cho nhom/san-pham đưa tên, cha về WordPress →
  // tự áp lại sườn ngay sau đó, kể cả khi không ghi `suon` trong --nhap (Fable S-03).
  if (buoc.includes("suon") || (ghiDe && (buoc.includes("nhom") || buoc.includes("san-pham")))) await (await import("./suon")).apSuon(payload, tk, ghiDe);
  // Phase 5 (T064–T067): chuyên mục, trang, bài, công trình, chuyển hướng phạm vi bài, PDF gắn bài.
  const chayPhase5 = async (t: Record<string, number>) => {
    if (buoc.includes("chuyen-muc")) await (await import("./trang")).nhapChuyenMuc(payload, wp, t, ghiDe);
    if (buoc.includes("trang")) await (await import("./trang")).nhapTrang(payload, wp, t, ghiDe);
    if (buoc.includes("bai-viet")) await (await import("./baiViet")).nhapBaiViet(payload, wp, t, thamSo("--gioi-han") ? Number(thamSo("--gioi-han")) : undefined, ghiDe);
    if (buoc.includes("cong-trinh")) await (await import("./congTrinh")).nhapCongTrinh(payload, t, ghiDe);
    if (buoc.includes("chuyen-huong-bai")) await (await import("./chuyenHuongRankMath")).nhapChuyenHuongBai(payload, t);
    if (buoc.includes("tai-lieu-bai")) await (await import("./taiLieu")).nhapTepBai(payload, t);
  };
  if (co("--so-sanh")) {
    // T070: hai lượt CÓ GHI, so từng bản ghi (bỏ trường thời gian) — lượt hai phải không đổi gì.
    const { chupBanGhi, soBanGhi } = await import("./soSanh");
    await chayPhase5(tk);
    const truoc = await chupBanGhi(payload);
    const tk2: Record<string, number> = {};
    await chayPhase5(tk2);
    const sau = await chupBanGhi(payload);
    const khac = soBanGhi(truoc, sau);
    console.log("\n== So sánh hai lượt nhập ==");
    console.table(tk2);
    console.log(khac.length ? `KHÁC ${khac.length} bản ghi:\n${khac.slice(0, 30).join("\n")}` : `Không khác bản ghi nào (${Object.values(truoc).reduce((a, m) => a + m.size, 0)} bản ghi).`);
    tk["so-sanh-khac"] = khac.length;
  } else await chayPhase5(tk);
  if (["trang", "bai-viet"].some((b) => buoc.includes(b))) {
    const { vietBaoCaoHtml, demChuaXuLy } = await import("./baoCaoHtml");
    console.log(`Báo cáo HTML: ${vietBaoCaoHtml()} — chưa xử lý: ${demChuaXuLy()}`);
    tk["html-chua-xu-ly"] = demChuaXuLy();
  }
  await wp.db.end();
  console.log(`\nĐã nhập trong ${Math.round((Date.now() - batDau) / 1000)} giây:`);
  console.table(tk);
  // Có lỗi hoặc xung đột → mã thoát 1 (Codex P3-06).
  const loi = Object.entries(tk).filter(([k, v]) => /loi|xung-dot|so-sanh-khac|chua-xu-ly|giu-lai-co-mat-khau|co-mat-khau-da-cong-khai/.test(k) && v > 0);
  process.exit(loi.length ? 1 : 0);
}

const dump = thamSo("--dump");
if (dump) await napDump(path.resolve(GOC, dump));
if (co("--chi-dem") || dump) await dem();
if ((co("--so-sanh") && !nhap) || thamSo("--uploads")) {
  // Rà soát Codex SKV-23: chế độ chưa làm phải báo lỗi, không được thoát 0 như đã xong.
  console.error(co("--so-sanh") ? "--so-sanh cần --nhap <các bước Phase 5>." : "CHƯA HỖ TRỢ: --uploads (T042).");
  process.exit(2);
}
if (!dump && !co("--chi-dem") && !co("--so-sanh") && !nhap) {
  console.log("Dùng: --dump <file.sql.gz> | --chi-dem | --so-sanh");
}
void execFileSync;
