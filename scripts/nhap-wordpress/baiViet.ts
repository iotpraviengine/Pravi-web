/**
 * Nhập bài viết (T065) từ bản sao WordPress, qua làm sạch HTML (T027).
 * - Chỉ nhập bài danh mục URL xếp "giu"/"cap-nhat" (du-lieu/url-cu.csv). Bài "Gộp"/"Gỡ" chưa có đích hoặc chưa duyệt đã được
 *   danh mục xếp "giu" (tạm giữ, quyết định 19/11); bài đã có đích là dòng "go" → chuyển hướng (chuyenHuongRankMath.ts);
 *   6 bài khử khuẩn/PRAVI là "xoa-han" (410) — không nhập.
 * - 4 bài "Cập nhật": CHƯA có bản đã sửa (báo cáo dọn dẹp chỉ đánh dấu cần cập nhật) → nhập bản WordPress, đếm riêng để
 *   nhân viên sửa trong CMS (ghi ở docs/ket-qua-nhap.md).
 * - Giữ ngày đăng/ngày sửa, ảnh đại diện (Media trỏ đường dẫn gốc), SEO Rank Math (bỏ mẫu có biến).
 * - `sanPhamLienQuan`: các liên kết trong bài tới trang sản phẩm đang sống (kể cả qua một chuyển hướng tới sản phẩm).
 * - Định danh khi nhập lại: wpId. Đã có → giữ nguyên nội dung (của biên tập), trừ --ghi-de (Codex P3-07).
 */
import type { Payload } from "payload";

import { ghiShortcode } from "./baoCaoHtml";
import { MoRongShortcode } from "./shortcode";
import { boTepHong, tepHongTrenWebCu } from "./tepHong";
import { lamSachHtml } from "./lamSachHtml";
import { coKyTuNgoaiAscii, docDanhMucUrl, layMedia, luuCoUrl, seoSach, type ThongKe } from "./sanPham";
import { layMeta, truyVan, type Wp } from "./wp";

const giaiMaHtml = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&#8211;/g, "–")
    .replace(/&#8212;/g, "—")
    .replace(/&#8216;|&#8217;/g, "’")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&quot;/g, '"')
    .replace(/&#038;/g, "&");

/** Ngày WordPress ("YYYY-MM-DD HH:MM:SS", GMT) → ISO; giá trị rỗng 0000-… → null. */
export const ngayWp = (gmt?: string | null, local?: string | null): string | null => {
  const g = gmt && !gmt.startsWith("0000") ? `${gmt.replace(" ", "T")}Z` : local && !local.startsWith("0000") ? `${local.replace(" ", "T")}+07:00` : null;
  if (!g) return null;
  const d = new Date(g);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

const vanBan = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
export const tomTatTu = (excerpt: string, html: string) => {
  const s = vanBan(lamSachHtml(excerpt || "").html) || vanBan(html);
  return s.length > 220 ? `${s.slice(0, 217).replace(/\s+\S*$/, "")}…` : s || undefined;
};

/** Khóa tra (đã chuẩn hóa) của một href tương đối trong bài, null nếu không phải trang nội bộ. */
const khoaHref = (href: string): string | null => {
  if (!href.startsWith("/") || href.startsWith("//") || href.startsWith("/wp-content/")) return null;
  try {
    return decodeURIComponent(new URL(href, "https://x").pathname).normalize("NFC").toLowerCase().replace(/^\/+|\/+$/g, "");
  } catch {
    return null;
  }
};

/** slug → id sản phẩm đang sống; tu → den của chuyển hướng (một bước) để bắt liên kết cũ tới sản phẩm. */
async function bangTraSanPham(payload: Payload) {
  const dd = await payload.find({ collection: "duong-dan", where: { loai: { equals: "san-pham" } }, limit: 0, pagination: false, depth: 0, overrideAccess: true });
  const sp = new Map((dd.docs as unknown as { slug: string; tro: string }[]).map((d) => [d.slug, Number(d.tro)]));
  const ch = await payload.find({ collection: "chuyen-huong", limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { tu: true, den: true } });
  const chuyen = new Map((ch.docs as unknown as { tu: string; den?: string | null }[]).filter((c) => c.den).map((c) => [c.tu, khoaHref(String(c.den)) ?? ""]));
  return (khoa: string): number | undefined => sp.get(khoa) ?? sp.get(chuyen.get(khoa) ?? "-");
}

export function sanPhamTrongBai(html: string, tra: (khoa: string) => number | undefined): number[] {
  const ids = new Set<number>();
  for (const m of html.matchAll(/<a\s[^>]*href="([^"]+)"/gi)) {
    const k = khoaHref(m[1]);
    const id = k ? tra(k) : undefined;
    if (id) ids.add(id);
  }
  return [...ids];
}

/** Mục danh mục giữ mà WordPress đặt mật khẩu: không nhập, đếm `*-giu-lai-co-mat-khau` (mã thoát 1, cần quyết định). */
export function baoNoiDungCoMatKhau(bo: "bai-viet" | "trang", wpIds: number[], tk: ThongKe) {
  for (const id of wpIds) {
    console.error(`  ! ${bo} wpId ${id} có mật khẩu trên WordPress — không nhập (cần quyết định)`);
    tk[`${bo}-giu-lai-co-mat-khau`] = (tk[`${bo}-giu-lai-co-mat-khau`] ?? 0) + 1;
  }
}

/** wpId (thuộc danh mục giữ) của bài/trang `publish` mà WordPress đặt mật khẩu — so theo số byte (collation coi " " = ""). */
export async function layWpIdCoMatKhau(wp: Wp, bo: "bai-viet" | "trang"): Promise<number[]> {
  const giu = docDanhMucUrl();
  const loai = bo === "bai-viet" ? "post" : "page";
  const r = await truyVan<{ ID: number }>(wp, `SELECT ID FROM {p}posts WHERE post_type='${loai}' AND post_status='publish' AND OCTET_LENGTH(post_password)>0`);
  return r.map((x) => x.ID).filter((id) => giu.has(`${bo}:${id}`));
}

/**
 * Codex P5-11 (lượt 3): kiểm TRƯỚC mọi lần ghi. Nếu một mục WordPress vừa đặt mật khẩu đang có bản ĐÃ XUẤT BẢN (chưa vào thùng
 * rác) trên web mới → dừng cả lượt nhập (mã thoát 1) và in danh sách. Bộ nhập không tự gỡ: quản trị viên gỡ theo vòng đời URL
 * (chọn trang đích hoặc 410) rồi mới nhập lại. Bản nháp không công khai nên chỉ cảnh báo.
 */
export async function chanNeuCoMatKhauDaCongKhai(payload: Payload, wp: Wp, bos: ("bai-viet" | "trang")[]) {
  const loi: string[] = [];
  for (const bo of bos) {
    const ids = await layWpIdCoMatKhau(wp, bo);
    if (!ids.length) continue;
    const cu = await payload.find({
      collection: bo,
      where: { and: [{ wpId: { in: ids } }, { _status: { equals: "published" } }] },
      limit: 0,
      pagination: false,
      depth: 0,
      overrideAccess: true,
      select: { wpId: true, slug: true },
    });
    for (const d of cu.docs as unknown as { wpId: number; slug: string }[]) loi.push(`${bo} wpId ${d.wpId} (/${d.slug}/)`);
  }
  if (!loi.length) return;
  console.error(`DỪNG trước khi ghi: ${loi.length} mục WordPress đã đặt mật khẩu nhưng ĐANG CÔNG KHAI trên web mới:`);
  for (const l of loi) console.error(`  ✗ ${l}`);
  console.error("Quản trị viên gỡ các URL này theo vòng đời URL (chọn trang đích hoặc 410) rồi chạy lại bộ nhập.");
  process.exit(1);
}

export async function nhapBaiViet(payload: Payload, wp: Wp, tk: ThongKe, gioiHan?: number, ghiDe = false) {
  const giu = docDanhMucUrl();
  const bai = await truyVan<{ ID: number; post_title: string; post_content: string; post_excerpt: string; post_date: string; post_date_gmt: string; post_modified: string; post_modified_gmt: string }>(
    wp,
    "SELECT ID, post_title, post_content, post_excerpt, CAST(post_date AS CHAR) post_date, CAST(post_date_gmt AS CHAR) post_date_gmt, CAST(post_modified AS CHAR) post_modified, CAST(post_modified_gmt AS CHAR) post_modified_gmt FROM {p}posts WHERE post_type='post' AND post_status='publish' AND OCTET_LENGTH(post_password)=0 ORDER BY ID",
  );
  // Codex P5-02/P5-11: bài có mật khẩu KHÔNG được công khai (bản đã công khai bị chặn trước ở index.ts).
  baoNoiDungCoMatKhau("bai-viet", await layWpIdCoMatKhau(wp, "bai-viet"), tk);
  const chon = bai.filter((b) => giu.has(`bai-viet:${b.ID}`)).slice(0, gioiHan ?? Infinity);
  tk["bai-viet-bo-qua"] = bai.length - bai.filter((b) => giu.has(`bai-viet:${b.ID}`)).length;
  const ids = chon.map((b) => b.ID);
  const meta = await layMeta(wp, ids, ["_thumbnail_id", "rank_math_title", "rank_math_description"]);

  // Chuyên mục của từng bài → id ChuyenMuc đã nhập (theo wpId). Chuyên mục không nhập (Tin Tức = /tin-tuc/) bỏ qua.
  const quanHe = await truyVan<{ object_id: number; term_id: number }>(
    wp,
    "SELECT tr.object_id, tt.term_id FROM {p}term_relationships tr JOIN {p}term_taxonomy tt ON tt.term_taxonomy_id=tr.term_taxonomy_id WHERE tt.taxonomy='category'",
  );
  const cmR = await payload.find({ collection: "chuyen-muc", limit: 0, pagination: false, depth: 0, draft: true, trash: true, overrideAccess: true, select: { wpId: true } });
  const cmTheoWp = new Map((cmR.docs as unknown as { id: number; wpId?: number }[]).filter((c) => c.wpId).map((c) => [Number(c.wpId), c.id]));
  const cmCuaBai = new Map<number, number[]>();
  for (const q of quanHe) {
    const id = cmTheoWp.get(q.term_id);
    if (id === undefined) continue;
    cmCuaBai.set(q.object_id, [...(cmCuaBai.get(q.object_id) ?? []), id]);
  }

  // Ảnh đại diện: tệp + alt của attachment.
  const idAnh = [...new Set(ids.map((i) => Number(meta.get(i)?.get("_thumbnail_id"))).filter((x) => x > 0))];
  const metaAnh = await layMeta(wp, idAnh, ["_wp_attached_file", "_wp_attachment_image_alt"]);
  const tieuDeAnh = new Map(
    (idAnh.length ? await truyVan<{ ID: number; post_title: string }>(wp, `SELECT ID, post_title FROM {p}posts WHERE ID IN (${idAnh.map(() => "?").join(",")})`, idAnh) : []).map((r) => [r.ID, r.post_title]),
  );
  const cacheMedia = new Map<number, number | string>();
  const traSp = await bangTraSanPham(payload);
  const mr = new MoRongShortcode(wp);
  await mr.napTruoc(chon.map((b) => b.post_content ?? ""));

  for (const b of chon) {
    const dong = giu.get(`bai-viet:${b.ID}`)!;
    const tieuDe = giaiMaHtml(b.post_title);
    const mo = mr.moRongCoGhi(b.post_content ?? "");
    const lam = lamSachHtml(mo.html);
    const hong = boTepHong(lam.html); // Codex P5-03: tham chiếu tệp đã 404 sẵn trên web cũ
    const sach = { ...lam, html: hong.html };
    ghiShortcode("bai-viet", b.ID, dong.khoa, sach.ghi.shortcodeBo, mo.thatBai, mo.daBo, hong.daBo);
    const m = meta.get(b.ID);
    const anhId = Number(m?.get("_thumbnail_id"));
    const tepGoc = anhId > 0 ? metaAnh.get(anhId)?.get("_wp_attached_file") : undefined;
    // Ảnh đại diện đã 404 sẵn trên web cũ → không gắn (Codex P5-03).
    const tep = tepGoc && !tepHongTrenWebCu().has(`/wp-content/uploads/${tepGoc.replace(/^\/+/, "")}`) ? tepGoc : undefined;
    const anhDaiDien = tep
      ? await layMedia(payload, cacheMedia, { id: anhId, file: tep, alt: metaAnh.get(anhId)?.get("_wp_attachment_image_alt") ?? "", tieuDe: tieuDeAnh.get(anhId) ?? "", tenSp: tieuDe }, false)
      : null; // null (không phải undefined) để bỏ được ảnh đại diện cũ khi nhập lại
    const data = {
      tieuDe,
      ngayDang: ngayWp(b.post_date_gmt, b.post_date) ?? new Date().toISOString(),
      ngaySua: ngayWp(b.post_modified_gmt, b.post_modified) ?? undefined,
      chuyenMuc: cmCuaBai.get(b.ID) ?? [],
      anhDaiDien,
      tomTat: tomTatTu(b.post_excerpt, sach.html),
      noiDung: sach.html,
      sanPhamLienQuan: sanPhamTrongBai(sach.html, traSp),
      seo: { tieuDe: seoSach(m?.get("rank_math_title")), moTa: seoSach(m?.get("rank_math_description")) },
      slug: dong.khoa,
      wpId: b.ID,
      slugCu: coKyTuNgoaiAscii(dong.khoa) ? dong.khoa : undefined,
      _status: "published",
    };
    await luuCoUrl(payload, "bai-viet", b.ID, data, { ghiDe, tk });
    tk["bai-viet"] = (tk["bai-viet"] ?? 0) + 1;
    if (dong.phan_loai === "cap-nhat") tk["bai-viet-cap-nhat-chua-co-ban-sua"] = (tk["bai-viet-cap-nhat-chua-co-ban-sua"] ?? 0) + 1;
    if (data.sanPhamLienQuan.length) tk["bai-viet-co-san-pham-lien-quan"] = (tk["bai-viet-co-san-pham-lien-quan"] ?? 0) + 1;
  }
}
