/**
 * Nhập thương hiệu (T037), nhóm sản phẩm (T038), ảnh và sản phẩm (T040) từ bản sao WordPress.
 * - Chỉ nhập mục danh mục URL xếp "giu"/"cap-nhat" đúng thực thể (du-lieu/url-cu.csv) — sản phẩm ngừng bán, mục đã chuyển
 *   hướng không nhập. Định danh khi nhập lại: wpId (cập nhật, không tạo trùng).
 * - Thông số cũ tách khỏi mô tả và tab → `thongSo` chưa đối chiếu; HTML gốc giữ ở `noiDungGoc`.
 * - Mỗi tài liệu có URL chạy trong giao dịch có khóa URL (trongGiaoDichUrl), context.nhapWordPress để giữ slug cũ.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import type { Payload } from "payload";

import { trongGiaoDichUrl } from "../../src/hooks/giaoDichUrl";
import { lamSachHtml } from "./lamSachHtml";
import { soLieuTrongVan, tachSanPham } from "./tachThongSo";
import { duongDanTep, layMeta, mimeTuTen, phpUnserialize, truyVan, type Wp } from "./wp";

type DongUrl = { khoa: string; phan_loai: string; thuc_the: string };

function docDanhMucUrl(): Map<string, DongUrl> {
  const t = readFileSync(path.resolve("du-lieu/url-cu.csv"), "utf8").replace(/^﻿/, "");
  const kq = new Map<string, DongUrl>();
  for (const dong of t.split("\n").slice(1)) {
    const o = [...dong.matchAll(/"((?:[^"]|"")*)"/g)].map((m) => m[1].replace(/""/g, '"'));
    if (o.length >= 4 && (o[2] === "giu" || o[2] === "cap-nhat") && o[3]) kq.set(o[3], { khoa: o[0], phan_loai: o[2], thuc_the: o[3] });
  }
  return kq; // theo thực thể "loai:wpId"
}

const giaiMa = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};
const coKyTuNgoaiAscii = (s: string) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);

/** Tiêu đề/mô tả SEO của Rank Math: bỏ nếu là mẫu có biến (%title%…). */
const seoSach = (s?: string) => (s && !s.includes("%") ? s.trim() : undefined);

export type ThongKe = Record<string, number>;

export async function nhapThuongHieu(payload: Payload, wp: Wp, tk: ThongKe) {
  const terms = await truyVan<{ term_id: number; name: string; slug: string }>(
    wp,
    "SELECT t.term_id, t.name, t.slug FROM {p}terms t JOIN {p}term_taxonomy tt ON tt.term_id=t.term_id WHERE tt.taxonomy='pa_thuong-hieu'",
  );
  const brands = JSON.parse(readFileSync(path.resolve("content/brands.json"), "utf8")) as { name: string; badge?: string; text?: string; featured?: boolean }[];
  const TRONG_TAM = ["ledman", "novastar", "boe", "pixelhue", "djpower", "muxwave"];
  // Tên miền tài liệu chính thức: chỉ ghi khi chắc chắn; còn lại để nhân viên bổ sung (không đoán).
  const TEN_MIEN: Record<string, string[]> = { novastar: ["novastar.tech"], pixelhue: ["pixelhue.com"] };
  const ds = [...terms.map((t) => ({ ten: t.name, slug: t.slug, wpTermId: t.term_id })), { ten: "Chưa rõ hãng", slug: "chua-ro-hang", wpTermId: 0 }];
  for (const b of brands) if (!ds.some((d) => d.slug === b.name.toLowerCase().replace(/[^a-z0-9]+/g, ""))) ds.push({ ten: b.name, slug: b.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), wpTermId: 0 });
  for (const d of ds) {
    const b = brands.find((x) => x.name.toLowerCase().replace(/[^a-z0-9]/g, "") === d.slug.replace(/[^a-z0-9]/g, ""));
    const data = {
      ten: d.ten,
      slug: d.slug,
      wpTermId: d.wpTermId || undefined,
      vaiTro: b?.badge?.match(/phân phối/i) ? ("nha-phan-phoi-chinh-thuc" as const) : ("doi-tac" as const),
      huyHieu: b?.badge,
      gioiThieu: b?.text,
      trongTam: TRONG_TAM.includes(d.slug),
      dangBan: d.slug !== "magnimage",
      hienTrangChu: Boolean(b?.featured),
      tenMienHang: (TEN_MIEN[d.slug] ?? []).map((tenMien) => ({ tenMien })),
    };
    const co = await payload.find({ collection: "thuong-hieu", where: { slug: { equals: d.slug } }, limit: 1, depth: 0 });
    if (co.docs[0]) await payload.update({ collection: "thuong-hieu", id: co.docs[0].id, data, depth: 0 });
    else await payload.create({ collection: "thuong-hieu", data, depth: 0 });
    tk["thuong-hieu"] = (tk["thuong-hieu"] ?? 0) + 1;
  }
}

export async function nhapNhom(payload: Payload, wp: Wp, tk: ThongKe) {
  const giu = docDanhMucUrl();
  const terms = await truyVan<{ term_id: number; name: string; slug: string; parent: number; description: string }>(
    wp,
    "SELECT t.term_id, t.name, t.slug, tt.parent, tt.description FROM {p}terms t JOIN {p}term_taxonomy tt ON tt.term_id=t.term_id WHERE tt.taxonomy='product_cat'",
  );
  const meta = new Map<number, Map<string, string>>();
  for (const r of await truyVan<{ term_id: number; meta_key: string; meta_value: string }>(wp, "SELECT term_id, meta_key, meta_value FROM {p}termmeta WHERE meta_key IN ('rank_math_title','rank_math_description')")) {
    if (!meta.has(r.term_id)) meta.set(r.term_id, new Map());
    meta.get(r.term_id)!.set(r.meta_key, r.meta_value);
  }
  const idTheoTerm = new Map<number, number | string>();
  // Hai lượt: tạo trước, gắn nhóm cha sau
  for (const lan of [1, 2]) {
    for (const t of terms) {
      const dong = giu.get(`nhom-san-pham:${t.term_id}`);
      if (!dong) continue;
      const slug = dong.khoa;
      const data: Record<string, unknown> = {
        ten: t.name.replace(/&amp;/g, "&"),
        moTa: lamSachHtml(t.description ?? "").html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() || undefined,
        seo: { tieuDe: seoSach(meta.get(t.term_id)?.get("rank_math_title")), moTa: seoSach(meta.get(t.term_id)?.get("rank_math_description")) },
        slug,
        wpId: t.term_id,
        slugCu: coKyTuNgoaiAscii(slug) ? slug : undefined,
        _status: "published",
      };
      if (lan === 2) {
        if (!t.parent || !idTheoTerm.has(t.parent)) continue;
        data.cha = idTheoTerm.get(t.parent);
      }
      const id = await luuCoUrl(payload, "nhom-san-pham", t.term_id, data);
      idTheoTerm.set(t.term_id, id);
      if (lan === 1) tk["nhom-san-pham"] = (tk["nhom-san-pham"] ?? 0) + 1;
    }
  }
}

/** Tạo/cập nhật theo wpId trong giao dịch có khóa URL. */
export async function luuCoUrl(payload: Payload, collection: "san-pham" | "nhom-san-pham", wpId: number, data: Record<string, unknown>) {
  return trongGiaoDichUrl(payload, async (req) => {
    req.context.nhapWordPress = true;
    const co = await payload.find({ collection, where: { wpId: { equals: wpId } }, limit: 1, depth: 0, trash: true, req, draft: true });
    // Nhập lại không được ghi đè thông số đã đối chiếu (bước da-soat hoặc nhân viên đã soát) bằng bảng cũ chưa đối chiếu.
    const cu = co.docs[0] as { thongSo?: { trangThai?: string }[] } | undefined;
    if (data.thongSo && cu?.thongSo?.some((h) => h.trangThai === "da-doi-chieu") && !(data.thongSo as { trangThai?: string }[]).some((h) => h.trangThai === "da-doi-chieu")) {
      delete data.thongSo;
    }
    const doc = co.docs[0]
      ? await payload.update({ collection, id: co.docs[0].id, data: data as never, depth: 0, req, context: { nhapWordPress: true } })
      : await payload.create({ collection, data: data as never, depth: 0, req, context: { nhapWordPress: true } });
    return doc.id;
  });
}

/** Bản ghi Media cho một tệp WordPress (không tải lại tệp — trỏ đường dẫn gốc). */
async function layMedia(payload: Payload, cache: Map<number, number | string>, att: { id: number; file: string; alt: string; tieuDe: string }) {
  if (cache.has(att.id)) return cache.get(att.id)!;
  const duong = duongDanTep(att.file);
  const co = await payload.find({ collection: "media", where: { duongDanCu: { equals: duong } }, limit: 1, depth: 0 });
  const doc =
    co.docs[0] ??
    (await payload.create({
      collection: "media",
      data: { duongDanCu: duong, alt: att.alt || att.tieuDe, altTuDong: !att.alt, filename: path.posix.basename(att.file), mimeType: mimeTuTen(att.file) } as never,
      depth: 0,
    }));
  cache.set(att.id, doc.id);
  return doc.id;
}

export async function nhapSanPham(payload: Payload, wp: Wp, tk: ThongKe, gioiHan?: number) {
  const giu = docDanhMucUrl();
  const sp = await truyVan<{ ID: number; post_title: string; post_name: string; post_content: string; post_excerpt: string }>(
    wp,
    "SELECT ID, post_title, post_name, post_content, post_excerpt FROM {p}posts WHERE post_type='product' AND post_status='publish' ORDER BY ID",
  );
  const chon = sp.filter((s) => giu.has(`san-pham:${s.ID}`)).slice(0, gioiHan ?? Infinity);
  tk["san-pham-bo-qua"] = sp.length - sp.filter((s) => giu.has(`san-pham:${s.ID}`)).length;
  const ids = chon.map((s) => s.ID);
  const meta = await layMeta(wp, ids, ["_thumbnail_id", "_product_image_gallery", "yikes_woo_products_tabs", "rank_math_title", "rank_math_description"]);

  // Hãng (thuộc tính pa_thuong-hieu) và nhóm (product_cat)
  const quanHe = await truyVan<{ object_id: number; taxonomy: string; term_id: number }>(
    wp,
    `SELECT tr.object_id, tt.taxonomy, tt.term_id FROM {p}term_relationships tr JOIN {p}term_taxonomy tt ON tt.term_taxonomy_id=tr.term_taxonomy_id WHERE tt.taxonomy IN ('pa_thuong-hieu','product_cat') AND tr.object_id IN (${ids.join(",") || 0})`,
  );
  const hangTheoTerm = new Map<number, number | string>();
  for (const h of (await payload.find({ collection: "thuong-hieu", limit: 0, pagination: false, depth: 0 })).docs) if (h.wpTermId) hangTheoTerm.set(Number(h.wpTermId), h.id);
  const chuaRo = (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: "chua-ro-hang" } }, limit: 1, depth: 0 })).docs[0]?.id;
  const nhomTheoTerm = new Map<number, number | string>();
  for (const n of (await payload.find({ collection: "nhom-san-pham", limit: 0, pagination: false, depth: 0, draft: true })).docs) if (n.wpId) nhomTheoTerm.set(Number(n.wpId), n.id);

  // Ảnh
  const attIds = new Set<number>();
  for (const id of ids) {
    const m = meta.get(id);
    if (m?.get("_thumbnail_id")) attIds.add(Number(m.get("_thumbnail_id")));
    for (const g of (m?.get("_product_image_gallery") ?? "").split(",").filter(Boolean)) attIds.add(Number(g));
  }
  const attMeta = await layMeta(wp, [...attIds], ["_wp_attached_file", "_wp_attachment_image_alt"]);
  const attTieuDe = new Map((await truyVan<{ ID: number; post_title: string }>(wp, `SELECT ID, post_title FROM {p}posts WHERE ID IN (${[...attIds].join(",") || 0})`)).map((r) => [r.ID, r.post_title]));
  const cacheMedia = new Map<number, number | string>();
  const trongVan: string[][] = [["wp_id", "slug", "gia_tri"]];

  let i = 0;
  for (const s of chon) {
    if (++i % 50 === 0) console.log(`  … sản phẩm ${i}/${chon.length}`);
    const m = meta.get(s.ID);
    let tabs: { title: string; content: string }[] = [];
    try {
      const raw = m?.get("yikes_woo_products_tabs");
      if (raw) tabs = Object.values(phpUnserialize(raw) as Record<string, { title: string; content: string }>);
    } catch {
      tk["loi-tab"] = (tk["loi-tab"] ?? 0) + 1;
    }
    const tach = tachSanPham(s.post_excerpt, s.post_content, tabs);
    const hangTerm = quanHe.find((q) => q.object_id === s.ID && q.taxonomy === "pa_thuong-hieu")?.term_id;
    const hang = (hangTerm && hangTheoTerm.get(hangTerm)) || chuaRo;
    if (!hangTerm) tk["chua-ro-hang"] = (tk["chua-ro-hang"] ?? 0) + 1;
    const nhom = quanHe.filter((q) => q.object_id === s.ID && q.taxonomy === "product_cat").map((q) => nhomTheoTerm.get(q.term_id)).filter(Boolean);
    if (!nhom.length) {
      tk["thieu-nhom"] = (tk["thieu-nhom"] ?? 0) + 1;
      continue; // nhóm là bắt buộc — ghi vào thống kê để xử lý
    }
    const anh: (number | string)[] = [];
    for (const a of [m?.get("_thumbnail_id"), ...(m?.get("_product_image_gallery") ?? "").split(",")].filter(Boolean).map(Number)) {
      const am = attMeta.get(a);
      if (!am?.get("_wp_attached_file")) continue;
      anh.push(await layMedia(payload, cacheMedia, { id: a, file: am.get("_wp_attached_file")!, alt: am.get("_wp_attachment_image_alt") ?? "", tieuDe: attTieuDe.get(a) ?? s.post_title }));
    }
    const slug = giu.get(`san-pham:${s.ID}`)!.khoa;
    const mt = lamSachHtml(tach.moTaNgan).html;
    const nd = lamSachHtml(tach.noiDung).html;
    await luuCoUrl(payload, "san-pham", s.ID, {
      ten: s.post_title.trim(),
      thuongHieu: hang,
      nhom,
      trangThai: "con-ban",
      anh,
      moTaNgan: mt,
      noiDung: nd,
      canDuyetVan: tach.canDuyetVan,
      noiDungGoc: [s.post_excerpt, s.post_content, ...tabs.map((t) => `<!-- tab: ${t.title} -->${t.content}`)].join("\n<!-- ---- -->\n"),
      thongSo: tach.thongSo,
      seo: { tieuDe: seoSach(m?.get("rank_math_title")), moTa: seoSach(m?.get("rank_math_description")) },
      slug,
      wpId: s.ID,
      slugCu: coKyTuNgoaiAscii(slug) ? slug : undefined,
      _status: "published",
    });
    tk["san-pham"] = (tk["san-pham"] ?? 0) + 1;
    if (tach.canDuyetVan) for (const g of soLieuTrongVan(`${mt}\n${nd}`)) trongVan.push([String(s.ID), slug, g]);
    if (tach.canDuyetVan) tk["can-duyet-van"] = (tk["can-duyet-van"] ?? 0) + 1;
    tk["hang-thong-so"] = (tk["hang-thong-so"] ?? 0) + tach.thongSo.length;
  }
  tk["media"] = cacheMedia.size;
  // Báo cáo số liệu còn trong câu văn (người duyệt văn dùng; T046 dùng làm fixture). Chỉ ghi khi nhập đủ, không ghi khi --gioi-han.
  if (gioiHan === undefined) {
    mkdirSync(path.resolve("du-lieu/bao-cao"), { recursive: true });
    const csv = trongVan.map((d) => d.map((o) => `"${o.replace(/"/g, '""')}"`).join(",")).join("\n");
    writeFileSync(path.resolve("du-lieu/bao-cao/thong-so-trong-van.csv"), `﻿${csv}\n`, "utf8");
    tk["so-lieu-trong-van"] = trongVan.length - 1;
  }
  void giaiMa;
}
