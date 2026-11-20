/**
 * Catalog PDF giữ đường dẫn cũ (T042). Danh sách: các dòng `tep` *.pdf trong du-lieu/url-cu.csv (53 tệp, báo cáo
 * "Catalog PDF giữ lại"). Mỗi tệp → Media (duongDanCu, không tải tệp) + TaiLieu (hãng suy từ tên tệp, chỉ khi khớp
 * đúng slug thương hiệu; không khớp thì để trống cho nhân viên điền). Gắn vào sản phẩm có HTML gốc nhắc tới tệp đó.
 * Checksum SHA-256 lấy từ BẢN NGUỒN (NGUON_PDF, mặc định bản tải 19/11 trong du-lieu/nguon), không lấy từ bản đang phục vụ;
 * bản phục vụ (UPLOADS_DIR) khác hash nguồn → báo lỗi (Codex P3-09). Không có bản nguồn → để trống.
 * Gắn catalog chỉ đổi trường catalog, giữ trạng thái xuất bản; sản phẩm đang có bản nháp thì bỏ qua (Codex P3-07).
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Payload } from "payload";

import { trongGiaoDichUrl } from "../../src/hooks/giaoDichUrl";
import type { ThongKe } from "./sanPham";
import type { Wp } from "./wp";

type DongPdf = { khoa: string; url: string };

function docPdf(): DongPdf[] {
  const t = readFileSync(path.resolve("du-lieu/url-cu.csv"), "utf8").replace(/^﻿/, "");
  const kq: DongPdf[] = [];
  for (const dong of t.split("\n").slice(1)) {
    const o = [...dong.matchAll(/"((?:[^"]|"")*)"/g)].map((m) => m[1].replace(/""/g, '"'));
    if (o.length >= 3 && o[2] === "tep" && /\.pdf$/i.test(o[0])) kq.push({ khoa: o[0], url: o[1] });
  }
  return kq;
}

const loaiTuTen = (ten: string) => (/thong-so|spec|datasheet/i.test(ten) ? "datasheet" : /huong-dan|manual|user-guide/i.test(ten) ? "huong-dan" : "catalog");

/** Tên hiển thị từ tên tệp: bỏ đuôi, gạch nối → khoảng trắng, bỏ hậu tố "SKV Lighting". */
const tenTuTep = (tep: string) =>
  decodeURIComponent(path.posix.basename(tep, path.posix.extname(tep)))
    .replace(/[-_]+/g, " ")
    .replace(/\bskv lighting\b/i, "")
    .replace(/\s+/g, " ")
    .trim();

export async function nhapTaiLieu(payload: Payload, _wp: Wp, tk: ThongKe) {
  const ds = docPdf();
  const hangs = (await payload.find({ collection: "thuong-hieu", limit: 0, pagination: false, depth: 0 })).docs.filter((h) => h.slug !== "chua-ro-hang");
  // Sản phẩm + HTML gốc (trường chỉ người đăng nhập đọc được → overrideAccess mặc định của Local API)
  const sps = (await payload.find({ collection: "san-pham", limit: 0, pagination: false, depth: 0, draft: true, select: { noiDungGoc: true, catalog: true, _status: true } as never }))
    .docs as unknown as {
    id: number;
    noiDungGoc?: string;
    catalog?: (number | { id: number })[];
    _status?: string;
  }[];
  const themCatalog = new Map<number, Set<number>>();

  // P3-09: kiểm ĐỦ cả bản nguồn lẫn bản phục vụ và đối chiếu hash cho TOÀN BỘ danh sách TRƯỚC khi ghi gì. Thiếu tệp
  // hoặc sai hash → dừng (mã thoát 1). Chỉ bỏ qua khi chủ động đặt CHO_PHEP_THIEU_PDF=1 (máy chưa có PDF).
  const bam = (f: string) => (existsSync(f) ? createHash("sha256").update(readFileSync(f)).digest("hex") : undefined);
  const thuMucNguon = path.resolve(process.env.NGUON_PDF ?? "du-lieu/nguon/pdf-web-2026-11-19");
  const thuMucPhucVu = path.resolve(process.env.UPLOADS_DIR ?? "du-lieu/uploads");
  const hashNguon = new Map<string, string | undefined>();
  const loiTep: string[] = [];
  for (const d of ds) {
    const tuongDoi = decodeURIComponent(new URL(d.url).pathname).replace(/^\/wp-content\/uploads\//, "");
    const nguon = bam(path.join(thuMucNguon, tuongDoi));
    const phucVu = bam(path.join(thuMucPhucVu, tuongDoi));
    hashNguon.set(d.url, nguon);
    if (!nguon) loiTep.push(`thiếu bản nguồn: ${tuongDoi}`);
    else if (!phucVu) loiTep.push(`thiếu bản phục vụ: ${tuongDoi}`);
    else if (nguon !== phucVu) loiTep.push(`sai hash bản phục vụ: ${tuongDoi}`);
  }
  if (loiTep.length && process.env.CHO_PHEP_THIEU_PDF !== "1") {
    throw new Error(`Nghiệm thu PDF không đạt (${loiTep.length}): ${loiTep.slice(0, 5).join("; ")}. Không ghi gì.`);
  }
  tk["pdf-thieu-hoac-sai"] = loiTep.length;

  for (const d of ds) {
    const duong = new URL(d.url).pathname; // giữ đúng chữ hoa/thường như trên web cũ
    const tenTep = path.posix.basename(duong);
    const thap = tenTep.toLowerCase();
    const hang = hangs.find((h) => new RegExp(`(^|[^a-z0-9])${String(h.slug).replace(/-/g, "[- ]?")}([^a-z0-9]|$)`).test(thap));
    if (!hang) tk["pdf-chua-ro-hang"] = (tk["pdf-chua-ro-hang"] ?? 0) + 1;

    const coMedia = await payload.find({ collection: "media", where: { duongDanCu: { equals: duong } }, limit: 1, depth: 0 });
    const media =
      coMedia.docs[0] ??
      (await payload.create({ collection: "media", data: { duongDanCu: duong, alt: tenTuTep(tenTep), altTuDong: true, filename: tenTep, mimeType: "application/pdf" } as never, depth: 0 }));

    const lienQuan = sps.filter((s) => (s.noiDungGoc ?? "").toLowerCase().includes(thap)).map((s) => s.id);
    const checksum = hashNguon.get(d.url);
    const data = { ten: tenTuTep(tenTep), loai: loaiTuTen(thap) as "catalog" | "datasheet" | "huong-dan", hang: hang?.id, file: media.id, sanPham: lienQuan, checksum };
    // Tìm theo tệp; nếu Media từng bị xóa (tài liệu còn mà mất tệp) thì nhận lại tài liệu cùng tên đang thiếu tệp,
    // không tạo bản trùng.
    const coTl = await payload.find({
      collection: "tai-lieu",
      where: { or: [{ file: { equals: media.id } }, { and: [{ file: { exists: false } }, { ten: { equals: tenTuTep(tenTep) } }] }] },
      limit: 1,
      depth: 0,
    });
    const cuTl = coTl.docs[0] as unknown as { id: number; sanPham?: (number | { id: number })[]; checksum?: string | null } | undefined;
    // Đã có: tên, hãng, loại, liên kết do biên tập quản lý — chỉ HỢP NHẤT sản phẩm (không bỏ liên kết biên tập thêm) và
    // điền checksum khi còn trống (Codex P3-07 lượt 3).
    // Hợp nhất trên bản đọc lại NGAY TRƯỚC khi ghi, trong cùng giao dịch (Codex P3-23). Bộ nhập chạy khi đóng băng biên
    // tập (docs/nhap-wordpress.md) — Payload không có khóa lạc quan cho ghi đồng thời từ CMS.
    const tl = cuTl
      ? await trongGiaoDichUrl(payload, async (req) => {
          const moi = (await payload.find({ collection: "tai-lieu", where: { id: { equals: cuTl.id } }, limit: 1, depth: 0, req })).docs[0] as unknown as typeof cuTl;
          return payload.update({
            collection: "tai-lieu",
            id: cuTl.id,
            data: {
              sanPham: [...new Set([...(moi?.sanPham ?? []).map((x) => (typeof x === "object" ? x.id : x)), ...lienQuan])],
              ...(moi?.checksum ? {} : { checksum }),
              ...((moi as { file?: unknown } | undefined)?.file ? {} : { file: media.id }),
            },
            depth: 0,
            req,
          });
        })
      : await payload.create({ collection: "tai-lieu", data, depth: 0 });
    for (const id of lienQuan) {
      if (!themCatalog.has(id)) themCatalog.set(id, new Set());
      themCatalog.get(id)!.add(tl.id);
    }
    tk["tai-lieu-pdf"] = (tk["tai-lieu-pdf"] ?? 0) + 1;
    if (!lienQuan.length) tk["pdf-khong-gan-san-pham"] = (tk["pdf-khong-gan-san-pham"] ?? 0) + 1;
  }

  // Gắn catalog vào sản phẩm (chỉ trường catalog — không đụng URL, không đổi trạng thái xuất bản)
  for (const [id, tls] of themCatalog) {
    // Đọc lại bản mới nhất TRONG giao dịch có khóa (không dùng danh sách chụp trước) rồi mới hợp nhất (Codex P3-07).
    const daGhi = await trongGiaoDichUrl(payload, async (req) => {
      req.context.nhapWordPress = true;
      const sp = (await payload.find({ collection: "san-pham", where: { id: { equals: id } }, limit: 1, depth: 0, draft: true, req })).docs[0] as unknown as
        | { _status?: string; catalog?: (number | { id: number })[] }
        | undefined;
      if (!sp || sp._status === "draft") return false;
      const cu = (sp.catalog ?? []).map((c) => (typeof c === "object" ? c.id : c));
      const moi = [...new Set([...cu, ...tls])];
      if (moi.length === cu.length) return true;
      await payload.update({ collection: "san-pham", id, data: { catalog: moi, _status: sp._status } as never, depth: 0, req, context: { nhapWordPress: true } });
      return true;
    });
    if (!daGhi) {
      tk["catalog-bo-qua-ban-nhap"] = (tk["catalog-bo-qua-ban-nhap"] ?? 0) + 1;
      continue;
    }
    tk["san-pham-co-catalog"] = (tk["san-pham-co-catalog"] ?? 0) + 1;
  }
}

/**
 * Gắn PDF với bài (T067, bổ sung T042): bài có liên kết tới một PDF trong danh sách 53 tệp (đường dẫn /wp-content/uploads/…)
 * → `BaiViet.tepDinhKem` thêm TaiLieu của tệp đó. Chỉ đổi trường tepDinhKem, giữ trạng thái xuất bản; bài đang có bản nháp
 * thì bỏ qua (Codex P3-07). Hợp nhất, không bỏ liên kết biên tập đã thêm.
 */
export async function nhapTepBai(payload: Payload, tk: ThongKe) {
  const ds = docPdf();
  const tlTheoDuong = new Map<string, number | string>();
  for (const d of ds) {
    const duong = new URL(d.url).pathname;
    const m = (await payload.find({ collection: "media", where: { duongDanCu: { equals: duong } }, limit: 1, depth: 0, overrideAccess: true })).docs[0];
    if (!m) continue;
    const tl = (await payload.find({ collection: "tai-lieu", where: { file: { equals: m.id } }, limit: 1, depth: 0, overrideAccess: true })).docs[0];
    if (tl) tlTheoDuong.set(decodeURIComponent(duong).toLowerCase(), tl.id);
  }
  const bai = (await payload.find({ collection: "bai-viet", limit: 0, pagination: false, depth: 0, draft: true, overrideAccess: true, select: { noiDung: true } })).docs as unknown as {
    id: number;
    noiDung?: string | null;
  }[];
  for (const b of bai) {
    const can = new Set<number | string>();
    for (const m of (b.noiDung ?? "").matchAll(/href="(\/wp-content\/uploads\/[^"]+\.pdf)"/gi)) {
      let k = m[1];
      try {
        k = decodeURIComponent(k);
      } catch {
        /* giữ nguyên */
      }
      const id = tlTheoDuong.get(k.toLowerCase());
      if (id !== undefined) can.add(id);
    }
    if (!can.size) continue;
    const kq = await trongGiaoDichUrl(payload, async (req) => {
      req.context.nhapWordPress = true;
      const ban = (await payload.find({ collection: "bai-viet", where: { id: { equals: b.id } }, limit: 1, depth: 0, draft: true, req })).docs[0] as unknown as
        | { _status?: string; tepDinhKem?: (number | { id: number })[] }
        | undefined;
      if (!ban || ban._status === "draft") return "bo-qua";
      const cu = (ban.tepDinhKem ?? []).map((x) => (typeof x === "object" ? x.id : x));
      const moi = [...new Set([...cu, ...can])];
      if (moi.length === cu.length) return "da-co";
      await payload.update({ collection: "bai-viet", id: b.id, data: { tepDinhKem: moi, _status: ban._status } as never, depth: 0, req, context: { nhapWordPress: true } });
      return "gan";
    });
    tk[`bai-viet-pdf-${kq}`] = (tk[`bai-viet-pdf-${kq}`] ?? 0) + 1;
  }
}
