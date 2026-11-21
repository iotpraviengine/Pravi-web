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

export type DongUrl = { khoa: string; phan_loai: string; thuc_the: string };

export function docDanhMucUrl(): Map<string, DongUrl> {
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
export const coKyTuNgoaiAscii = (s: string) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);

/** Tiêu đề/mô tả SEO của Rank Math: bỏ nếu là mẫu có biến (%title%…). */
export const seoSach = (s?: string) => (s && !s.includes("%") ? s.trim() : undefined);

export type ThongKe = Record<string, number>;

export async function nhapThuongHieu(payload: Payload, wp: Wp, tk: ThongKe, ghiDe = false) {
  const terms = await truyVan<{ term_id: number; name: string; slug: string }>(
    wp,
    "SELECT t.term_id, t.name, t.slug FROM {p}terms t JOIN {p}term_taxonomy tt ON tt.term_id=t.term_id WHERE tt.taxonomy='pa_thuong-hieu'",
  );
  const brands = JSON.parse(readFileSync(path.resolve("content/brands.json"), "utf8")) as { name: string; badge?: string; text?: string; featured?: boolean }[];
  const TRONG_TAM = ["ledman", "novastar", "boe", "pixelhue", "djpower", "muxwave"];
  // Sếp 21/11: NovaStar, PixelHue, BOE lên đầu; rồi các hãng trọng tâm (tô đỏ) LedMan, DJPower, Muxwave.
  const DOI_TAC_TRANG_CHU = ["novastar", "pixelhue", "boe", "ledman", "djpower", "muxwave", "gloshine", "yellow-river", "magnimage", "filmbase"];
  // Tên miền tài liệu chính thức: chỉ ghi khi chắc chắn; còn lại để nhân viên bổ sung (không đoán).
  // en-website001.oss-us-east-1.aliyuncs.com: kho tài liệu của trang NovaStar (đúng host bucket, không phải cả aliyuncs.com).
  const TEN_MIEN: Record<string, string[]> = { novastar: ["novastar.tech", "en-website001.oss-us-east-1.aliyuncs.com"], pixelhue: ["pixelhue.com"] };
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
      // Khối "Đối tác chính thức" của trang chủ bản duyệt (v17): đúng 10 hãng, đúng thứ tự (T054).
      hienTrangChu: DOI_TAC_TRANG_CHU.includes(d.slug),
      thuTu: DOI_TAC_TRANG_CHU.includes(d.slug) ? (DOI_TAC_TRANG_CHU.indexOf(d.slug) + 1) * 10 : 100,
      tenMienHang: (TEN_MIEN[d.slug] ?? []).map((tenMien) => ({ tenMien })),
    };
    const co = await payload.find({ collection: "thuong-hieu", where: { slug: { equals: d.slug } }, limit: 1, depth: 0 });
    // Đã có: thông tin hãng (tên miền chính thức, giới thiệu…) là dữ liệu biên tập — giữ nguyên, trừ khi --ghi-de (Codex P3-07).
    if (!co.docs[0]) await payload.create({ collection: "thuong-hieu", data, depth: 0 });
    else if (ghiDe) {
      const tenMienCu = ((co.docs[0] as { tenMienHang?: { tenMien?: string }[] }).tenMienHang ?? []).map((x) => ({ tenMien: x.tenMien }));
      await payload.update({ collection: "thuong-hieu", id: co.docs[0].id, data: { ...data, tenMienHang: tenMienCu.length ? tenMienCu : data.tenMienHang }, depth: 0 });
    } else tk["thuong-hieu-giu-nguyen"] = (tk["thuong-hieu-giu-nguyen"] ?? 0) + 1;
    tk["thuong-hieu"] = (tk["thuong-hieu"] ?? 0) + 1;
  }
}

export async function nhapNhom(payload: Payload, wp: Wp, tk: ThongKe, ghiDe = false) {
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
        canDuyetVan: true, // mô tả/SEO nhóm nhập từ WordPress chờ duyệt (Codex P3-18)
        _status: "published",
      };
      if (lan === 2) {
        if (!t.parent || !idTheoTerm.has(t.parent)) continue;
        data.cha = idTheoTerm.get(t.parent);
      }
      // Đã có: chỉ gắn nhóm cha khi còn trống; nội dung nhóm là của biên tập (Codex P3-07). Nhóm mà bước `suon` đã quyết nhóm
      // cha (kể cả "không có cha", ví dụ nhóm ứng dụng dưới Giải pháp) thì không điền lại theo WordPress (lỗi thấy 21/11).
      const suonQuyetCha = (cu: Record<string, unknown>) => Boolean(cu.suonDaAp && typeof cu.suonDaAp === "object" && "cha" in (cu.suonDaAp as object));
      const id = await luuCoUrl(payload, "nhom-san-pham", t.term_id, data, { ghiDe, tk, capNhat: (cu) => (lan === 2 && !cu.cha && !suonQuyetCha(cu) ? { cha: data.cha } : null) });
      idTheoTerm.set(t.term_id, id);
      if (lan === 1) tk["nhom-san-pham"] = (tk["nhom-san-pham"] ?? 0) + 1;
    }
  }
}

/**
 * Tạo theo wpId, hoặc cập nhật CÓ GIỚI HẠN khi đã có (Codex P3-07) — trong giao dịch có khóa URL.
 * - Chưa có: tạo đủ trường, xuất bản.
 * - Đã có, mặc định: chỉ ghi các trường bộ nhập quản lý (`capNhat(cu)`; null = để nguyên). Không bao giờ ghi slug,
 *   slugCu, trạng thái xuất bản, tình trạng kinh doanh khi cập nhật — đó là quyết định biên tập.
 * - Đã có, `--ghi-de`: ghi lại nội dung từ WordPress nhưng vẫn giữ slug, xuất bản, tình trạng kinh doanh.
 * - Bản mới nhất là bản nháp (nhân viên đang sửa) → bỏ qua, không đụng tới (cập nhật có thể xuất bản luôn bản nháp).
 * - Không bao giờ thay thông số đã đối chiếu bằng bảng cũ chưa đối chiếu.
 */
export type TuyChonLuu = { ghiDe?: boolean; capNhat?: (cu: Record<string, unknown>) => Record<string, unknown> | null; tk?: ThongKe };
const KHONG_GHI_KHI_CAP_NHAT = ["slug", "slugCu", "_status", "trangThai", "wpId"];

/** So giá trị bộ nhập định ghi với giá trị đang lưu (depth 0): rỗng/null/undefined như nhau, bỏ `id` của hàng mảng, ngày so theo thời điểm. */
const chuanSo = (v: unknown): unknown => {
  if (v === undefined || v === null || v === "") return null;
  if (Array.isArray(v)) return v.map(chuanSo);
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if ("id" in o && Object.keys(o).length > 1 && ("updatedAt" in o || "createdAt" in o)) return o.id; // quan hệ đã populate
    const e = Object.entries(o)
      .filter(([k]) => k !== "id")
      .map(([k, x]) => [k, chuanSo(x)] as const)
      .filter(([, x]) => x !== null)
      .sort(([a], [b]) => a.localeCompare(b));
    return e.length ? Object.fromEntries(e) : null;
  }
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? v : d.toISOString();
  }
  return v;
};
export const giongNhau = (a: unknown, b: unknown) => JSON.stringify(chuanSo(a)) === JSON.stringify(chuanSo(b));

const undefThanhNull = (v: unknown): unknown =>
  v === undefined ? null : Array.isArray(v) ? v.map(undefThanhNull) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, undefThanhNull(x)])) : v;
const boUndefined = (o: Record<string, unknown> | null) => (o ? Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) : null);

export type BoCoUrl = "san-pham" | "nhom-san-pham" | "bai-viet" | "chuyen-muc" | "trang" | "cong-trinh";

export async function luuCoUrl(payload: Payload, collection: BoCoUrl, wpId: number, data: Record<string, unknown>, tc: TuyChonLuu = {}) {
  return trongGiaoDichUrl(payload, async (req) => {
    req.context.nhapWordPress = true;
    const co = await payload.find({ collection, where: { wpId: { equals: wpId } }, limit: 1, depth: 0, trash: true, req, draft: true });
    const cu = co.docs[0] as unknown as (Record<string, unknown> & { id: number | string; _status?: string; thongSo?: { trangThai?: string }[] }) | undefined;
    if (!cu) return (await payload.create({ collection, data: data as never, depth: 0, req, context: { nhapWordPress: true } })).id;

    const dem = (k: string) => {
      if (tc.tk) tc.tk[k] = (tc.tk[k] ?? 0) + 1;
    };
    if (cu.deletedAt) {
      // Codex P5-06: mục trong thùng rác là quyết định biên tập — không ghi (update mặc định cũng không thấy nó).
      dem(`${collection}-bo-qua-thung-rac`);
      return cu.id;
    }
    if (cu._status === "draft") {
      dem(`${collection}-bo-qua-ban-nhap`);
      return cu.id;
    }
    // Codex P5-13: Payload BỎ QUA giá trị undefined khi ghi. --ghi-de là "ghi lại theo nguồn" → undefined thành null (xóa giá
    // trị cũ khi nguồn không còn); cập nhật một phần → bỏ khóa undefined. Nhờ vậy so sánh khớp đúng điều sẽ được lưu.
    let moi: Record<string, unknown> | null = tc.ghiDe ? (undefThanhNull({ ...data }) as Record<string, unknown>) : boUndefined(tc.capNhat?.(cu) ?? null);
    if (!moi) {
      dem(`${collection}-giu-nguyen`);
      return cu.id;
    }
    moi = Object.fromEntries(Object.entries(moi).filter(([k]) => !KHONG_GHI_KHI_CAP_NHAT.includes(k)));
    const thongSoMoi = moi.thongSo as { trangThai?: string }[] | undefined;
    if (thongSoMoi && cu.thongSo?.some((h) => h.trangThai === "da-doi-chieu") && !thongSoMoi.some((h) => h.trangThai === "da-doi-chieu")) delete moi.thongSo;
    // Codex P5-05: dữ liệu không đổi → không ghi (không tạo phiên bản, không đổi updatedAt).
    const doi = Object.entries(moi).filter(([k, v]) => !giongNhau(v, cu[k])).map(([k]) => k);
    if (!doi.length) {
      dem(`${collection}-khong-doi`);
      return cu.id;
    }
    for (const k of doi) dem(`${collection}-doi-truong-${k}`); // thống kê trường đổi (dò trường không ổn định giữa hai lượt)
    const doc = await payload.update({ collection, id: cu.id, data: { ...moi, _status: cu._status } as never, depth: 0, req, context: { nhapWordPress: true } });
    dem(`${collection}-cap-nhat`);
    return doc.id;
  });
}

/** Alt nhập từ WordPress chỉ giữ khi không mang số liệu ngoài tên sản phẩm; không thì dùng tên sản phẩm (Codex P3-02). */
export function altAnToan(alt: string, tenSp: string): string {
  const a = (alt ?? "").trim();
  return a && !/\d/.test(a.split(tenSp).join(" ")) ? a : tenSp;
}

/**
 * Tên tệp cho bản ghi Media mới: `filename` là duy nhất, nên hai tệp cùng tên ở hai thư mục (2023/10/a.jpg, 2024/01/a.jpg;
 * ảnh công trình 0.webp) thì bản sau dùng tên theo cả đường dẫn (2024-01-a.jpg). URL vẫn là đường dẫn gốc (duongDanCu).
 */
export async function tenTepDuyNhat(payload: Payload, duong: string): Promise<string> {
  const ten = path.posix.basename(duong);
  const co = await payload.find({ collection: "media", where: { filename: { equals: ten } }, limit: 1, depth: 0, overrideAccess: true });
  if (!co.docs[0]) return ten;
  return duong.replace(/^\/+/, "").replace(/^wp-content\/uploads\//, "").replace(/[\/\s]+/g, "-");
}

/** Bản ghi Media cho một tệp WordPress (không tải lại tệp — trỏ đường dẫn gốc). `suaAltCu`: chỉ bước sản phẩm sửa alt cũ. */
export async function layMedia(
  payload: Payload,
  cache: Map<number, number | string>,
  att: { id: number; file: string; alt: string; tieuDe: string; tenSp: string },
  suaAltCu = true,
) {
  if (cache.has(att.id)) return cache.get(att.id)!;
  const duong = duongDanTep(att.file);
  const alt = altAnToan(att.alt || att.tieuDe, att.tenSp);
  const co = await payload.find({ collection: "media", where: { duongDanCu: { equals: duong } }, limit: 1, depth: 0 });
  const cu = co.docs[0] as { id: number | string; alt?: string } | undefined;
  // Bản ghi cũ còn alt mang số liệu (nhập trước khi có quy tắc) → thay bằng alt an toàn.
  if (suaAltCu && cu && cu.alt && altAnToan(cu.alt, att.tenSp) !== cu.alt) await payload.update({ collection: "media", id: cu.id, data: { alt, altTuDong: true } as never, depth: 0 });
  const doc =
    cu ??
    (await payload.create({
      collection: "media",
      data: { duongDanCu: duong, alt, altTuDong: alt !== att.alt, filename: await tenTepDuyNhat(payload, duong), mimeType: mimeTuTen(att.file) } as never,
      depth: 0,
    }));
  cache.set(att.id, doc.id);
  return doc.id;
}

export async function nhapSanPham(payload: Payload, wp: Wp, tk: ThongKe, gioiHan?: number, ghiDe = false) {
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
  const trongVan: string[][] = [["wp_id", "slug", "noi", "gia_tri"]];
  // Quyết định của người dùng 19/11 (Codex P3-17): tên sản phẩm WordPress GIỮ NGUYÊN làm dữ liệu nhận diện (khách và Google
  // đang gọi theo tên này); tên có cụm "số + đơn vị" được liệt kê để nhân viên đối chiếu tài liệu hãng rồi sửa dần trong CMS.
  const tenCoThongSo: string[][] = [["wp_id", "slug", "ten", "cum_so_lieu"]];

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
      anh.push(await layMedia(payload, cacheMedia, { id: a, file: am.get("_wp_attached_file")!, alt: am.get("_wp_attachment_image_alt") ?? "", tieuDe: attTieuDe.get(a) ?? s.post_title, tenSp: s.post_title.trim() }));
    }
    const slug = giu.get(`san-pham:${s.ID}`)!.khoa;
    const mt = lamSachHtml(tach.moTaNgan).html;
    const nd = lamSachHtml(tach.noiDung).html;
    const seo = { tieuDe: seoSach(m?.get("rank_math_title")), moTa: seoSach(m?.get("rank_math_description")) };
    const noiDungGoc = [s.post_excerpt, s.post_content, ...tabs.map((t) => `<!-- tab: ${t.title} -->${t.content}`)].join("\n<!-- ---- -->\n");
    await luuCoUrl(payload, "san-pham", s.ID, {
      ten: s.post_title.trim(),
      thuongHieu: hang,
      nhom,
      trangThai: "con-ban", // sếp chốt 21/11: mọi sản phẩm đang bán (LED cũ, Kystar đã gỡ 301 ở đợt dọn 1)
      anh,
      moTaNgan: mt,
      noiDung: nd,
      // Văn và SEO nhập từ WordPress LUÔN chờ duyệt — bộ dò chỉ liệt kê chỗ cần xem (CSV), không tự công khai (Codex
      // P3-04 lượt 3). Biên tập viên bỏ cờ là thao tác duyệt (bị từ chối nếu còn số liệu).
      canDuyetVan: true,
      noiDungGoc,
      thongSo: tach.thongSo,
      seo,
      slug,
      wpId: s.ID,
      slugCu: coKyTuNgoaiAscii(slug) ? slug : undefined,
      _status: "published",
    }, { ghiDe, tk, capNhat: () => ({ noiDungGoc, thongSo: tach.thongSo }) }); // mặc định chỉ làm mới HTML gốc + bảng chưa đối chiếu
    tk["san-pham"] = (tk["san-pham"] ?? 0) + 1;
    const cumTen = soLieuTrongVan(`<p>${s.post_title.trim()}</p>`).filter((g) => !/[:：]/.test(g));
    if (cumTen.length) tenCoThongSo.push([String(s.ID), slug, s.post_title.trim(), cumTen.join(" | ")]);
    for (const g of soLieuTrongVan(`${mt}\n${nd}`, tach.thongSo)) trongVan.push([String(s.ID), slug, "van", g]);
    const seoVan = `<p>${seo.tieuDe ?? ""}</p><p>${seo.moTa ?? ""}</p>`.split(s.post_title.trim()).join(" ");
    for (const g of soLieuTrongVan(seoVan, tach.thongSo)) trongVan.push([String(s.ID), slug, "seo", g]);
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
    const csvTen = tenCoThongSo.map((d) => d.map((o) => `"${o.replace(/"/g, '""')}"`).join(",")).join("\n");
    writeFileSync(path.resolve("du-lieu/bao-cao/ten-co-thong-so.csv"), `\ufeff${csvTen}\n`, "utf8");
    tk["ten-co-thong-so"] = tenCoThongSo.length - 1;
  }
  void giaiMa;
}
