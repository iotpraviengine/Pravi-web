/**
 * Catalog PDF giữ đường dẫn cũ (T042). Danh sách: các dòng `tep` *.pdf trong du-lieu/url-cu.csv (53 tệp, báo cáo
 * "Catalog PDF giữ lại"). Mỗi tệp → Media (duongDanCu, không tải tệp) + TaiLieu (hãng suy từ tên tệp, chỉ khi khớp
 * đúng slug thương hiệu; không khớp thì để trống cho nhân viên điền). Gắn vào sản phẩm có HTML gốc nhắc tới tệp đó.
 * Checksum SHA-256 tính từ tệp trong UPLOADS_DIR (mặc định du-lieu/uploads) nếu đã có; chưa có tệp thì để trống.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Payload } from "payload";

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
  const sps = (await payload.find({ collection: "san-pham", limit: 0, pagination: false, depth: 0, draft: true, select: { noiDungGoc: true, catalog: true } as never })).docs as unknown as {
    id: number;
    noiDungGoc?: string;
    catalog?: (number | { id: number })[];
  }[];
  const themCatalog = new Map<number, Set<number>>();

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
    const tepMay = path.join(path.resolve(process.env.UPLOADS_DIR ?? "du-lieu/uploads"), decodeURIComponent(duong).replace(/^\/wp-content\/uploads\//, ""));
    const checksum = existsSync(tepMay) ? createHash("sha256").update(readFileSync(tepMay)).digest("hex") : undefined;
    if (!checksum) tk["pdf-chua-co-tep"] = (tk["pdf-chua-co-tep"] ?? 0) + 1;
    const data = { ten: tenTuTep(tenTep), loai: loaiTuTen(thap) as "catalog" | "datasheet" | "huong-dan", hang: hang?.id, file: media.id, sanPham: lienQuan, checksum };
    const coTl = await payload.find({ collection: "tai-lieu", where: { file: { equals: media.id } }, limit: 1, depth: 0 });
    const tl = coTl.docs[0]
      ? await payload.update({ collection: "tai-lieu", id: coTl.docs[0].id, data, depth: 0 })
      : await payload.create({ collection: "tai-lieu", data, depth: 0 });
    for (const id of lienQuan) {
      if (!themCatalog.has(id)) themCatalog.set(id, new Set());
      themCatalog.get(id)!.add(tl.id);
    }
    tk["tai-lieu-pdf"] = (tk["tai-lieu-pdf"] ?? 0) + 1;
    if (!lienQuan.length) tk["pdf-khong-gan-san-pham"] = (tk["pdf-khong-gan-san-pham"] ?? 0) + 1;
  }

  // Gắn catalog vào sản phẩm (chỉ trường catalog — không đụng URL, không đổi trạng thái xuất bản)
  const { trongGiaoDichUrl } = await import("../../src/hooks/giaoDichUrl");
  for (const [id, tls] of themCatalog) {
    const sp = sps.find((s) => s.id === id)!;
    const cu = (sp.catalog ?? []).map((c) => (typeof c === "object" ? c.id : c));
    const moi = [...new Set([...cu, ...tls])];
    await trongGiaoDichUrl(payload, async (req) => {
      req.context.nhapWordPress = true;
      await payload.update({ collection: "san-pham", id, data: { catalog: moi, _status: "published" } as never, depth: 0, req, context: { nhapWordPress: true } });
    });
    tk["san-pham-co-catalog"] = (tk["san-pham-co-catalog"] ?? 0) + 1;
  }
}
