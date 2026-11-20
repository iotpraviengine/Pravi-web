/**
 * Nhập chuyên mục và trang (T064) từ bản sao WordPress, qua làm sạch HTML (T027).
 * - Chỉ nhập mục danh mục URL xếp "giu"/"cap-nhat" đúng thực thể (du-lieu/url-cu.csv). Chuyên mục "Tin Tức" (/tin-tuc/)
 *   nay là tuyến cố định (danh mục ghi `tuyen-co-dinh:tin-tuc`) nên không thành chuyên mục; trang chủ, /san-pham/,
 *   /lien-he/ cũng là tuyến cố định. Trang LAMVT không có trong danh mục nên không nhập.
 * - Định danh khi nhập lại: wpId. Trang con: slug ghi đủ đường dẫn (ve-skv-lighting/tuyen-dung) đúng như danh mục.
 */
import type { Payload } from "payload";

import { lamSachHtml } from "./lamSachHtml";
import { ghiShortcode } from "./baoCaoHtml";
import { MoRongShortcode } from "./shortcode";
import { boTepHong } from "./tepHong";
import { baoNoiDungCoMatKhau, layWpIdCoMatKhau } from "./baiViet";
import { coKyTuNgoaiAscii, docDanhMucUrl, luuCoUrl, seoSach, type ThongKe } from "./sanPham";
import { layMeta, truyVan, type Wp } from "./wp";

const giaiMaHtml = (s: string) => s.replace(/&amp;/g, "&").replace(/&#8211;/g, "–").replace(/&#8217;/g, "’").replace(/&quot;/g, '"');

export async function nhapChuyenMuc(payload: Payload, wp: Wp, tk: ThongKe, ghiDe = false) {
  const giu = docDanhMucUrl();
  const terms = await truyVan<{ term_id: number; name: string; slug: string; description: string }>(
    wp,
    "SELECT t.term_id, t.name, t.slug, tt.description FROM {p}terms t JOIN {p}term_taxonomy tt ON tt.term_id=t.term_id WHERE tt.taxonomy='category'",
  );
  const meta = new Map<number, Map<string, string>>();
  for (const r of await truyVan<{ term_id: number; meta_key: string; meta_value: string }>(wp, "SELECT term_id, meta_key, meta_value FROM {p}termmeta WHERE meta_key IN ('rank_math_title','rank_math_description')")) {
    if (!meta.has(r.term_id)) meta.set(r.term_id, new Map());
    meta.get(r.term_id)!.set(r.meta_key, r.meta_value);
  }
  for (const t of terms) {
    const dong = giu.get(`chuyen-muc:${t.term_id}`);
    if (!dong) {
      tk["chuyen-muc-bo-qua"] = (tk["chuyen-muc-bo-qua"] ?? 0) + 1;
      continue;
    }
    const data = {
      ten: giaiMaHtml(t.name),
      moTa: lamSachHtml(t.description ?? "").html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() || undefined,
      seo: { tieuDe: seoSach(meta.get(t.term_id)?.get("rank_math_title")), moTa: seoSach(meta.get(t.term_id)?.get("rank_math_description")) },
      slug: dong.khoa,
      wpId: t.term_id,
      slugCu: coKyTuNgoaiAscii(dong.khoa) ? dong.khoa : undefined,
      _status: "published",
    };
    await luuCoUrl(payload, "chuyen-muc", t.term_id, data, { ghiDe, tk });
    tk["chuyen-muc"] = (tk["chuyen-muc"] ?? 0) + 1;
  }
}

export async function nhapTrang(payload: Payload, wp: Wp, tk: ThongKe, ghiDe = false) {
  const giu = docDanhMucUrl();
  const trang = await truyVan<{ ID: number; post_title: string; post_content: string }>(
    wp,
    "SELECT ID, post_title, post_content FROM {p}posts WHERE post_type='page' AND post_status='publish' AND OCTET_LENGTH(post_password)=0 ORDER BY ID",
  );
  // Codex P5-02/P5-11: trang có mật khẩu không công khai (so theo byte); bản đã công khai bị chặn trước ở index.ts.
  baoNoiDungCoMatKhau("trang", await layWpIdCoMatKhau(wp, "trang"), tk);
  const meta = await layMeta(
    wp,
    trang.map((t) => t.ID),
    ["rank_math_title", "rank_math_description"],
  );
  const mr = new MoRongShortcode(wp);
  await mr.napTruoc(trang.map((t) => t.post_content ?? ""));
  for (const t of trang) {
    const dong = giu.get(`trang:${t.ID}`);
    if (!dong || dong.khoa === "") {
      tk["trang-bo-qua"] = (tk["trang-bo-qua"] ?? 0) + 1; // không có trong danh mục, hoặc trang chủ (tuyến cố định)
      continue;
    }
    const mo = mr.moRongCoGhi(t.post_content ?? "");
    const lam = lamSachHtml(mo.html);
    const hong = boTepHong(lam.html); // Codex P5-03: tham chiếu tệp đã 404 sẵn trên web cũ
    const sach = { ...lam, html: hong.html };
    ghiShortcode("trang", t.ID, dong.khoa, sach.ghi.shortcodeBo, mo.thatBai, mo.daBo, hong.daBo);
    const data = {
      tieuDe: giaiMaHtml(t.post_title),
      noiDung: sach.html,
      seo: { tieuDe: seoSach(meta.get(t.ID)?.get("rank_math_title")), moTa: seoSach(meta.get(t.ID)?.get("rank_math_description")) },
      slug: dong.khoa,
      wpId: t.ID,
      slugCu: coKyTuNgoaiAscii(dong.khoa.replace(/\//g, "-")) ? dong.khoa : undefined,
      _status: "published",
    };
    // Đã có: nội dung trang là của biên tập — chỉ ghi lại khi --ghi-de (Codex P3-07).
    await luuCoUrl(payload, "trang", t.ID, data, { ghiDe, tk });
    tk.trang = (tk.trang ?? 0) + 1;
  }
}
