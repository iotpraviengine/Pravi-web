/**
 * Báo cáo làm sạch HTML (T070): mỗi tài liệu có shortcode bị bỏ một dòng trong du-lieu/bao-cao/html.csv.
 * - Shortcode bố cục (vc_*, et_pb_*, fusion_*, row/column…): bỏ thẻ, GIỮ nội dung bên trong — coi là đã xử lý.
 * - Shortcode khác: nội dung có thể bị mất → "chua-xu-ly"; nghiệm thu T070 đòi không còn dòng loại này
 *   (hoặc có quyết định ghi ở cột ghi_chu).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { DA_CHUYEN } from "./shortcode";

/** Bố cục / trang trí: bỏ thẻ, nội dung bên trong giữ nguyên (không mất chữ, ảnh). */
const BO_CUC = /^(vc_|et_pb_|fusion_|row|col|column|section|container|text_box|ux_text|ux_slider|ux_stack|gap|divider|accordion$|tabgroup$|lightbox|scroll_to|caption)(_inner)?(_\d+)?$|^(row|col)_inner(_\d+)?$/;

/** Shortcode WooCommerce và biểu mẫu đã quyết bỏ (trang giỏ hàng, thanh toán không còn — web mới không bán trực tuyến). */
export const BO_CO_QUYET_DINH: Record<string, string> = {
  woocommerce_cart: "Bỏ: web mới không có giỏ hàng (trang /cart/ giữ URL theo quyết định 19/11)",
  woocommerce_checkout: "Bỏ: web mới không có thanh toán trực tuyến (trang /checkout/ giữ URL theo quyết định 19/11)",
  "contact-form-7": "Bỏ: biểu mẫu WordPress thay bằng form báo giá mới (thanh gọi/Zalo và /lien-he/ có trên mọi trang)",
  ux_products: "Bỏ: danh sách sản phẩm động của theme — trang nhóm sản phẩm mới thay thế",
  blog_posts: "Bỏ: danh sách bài động của theme — /tin-tuc/ và trang chuyên mục thay thế",
  ux_pages: "Bỏ: danh sách trang con động của theme",
  ux_countdown: "Bỏ: đồng hồ đếm ngược của sự kiện đã qua",
  follow: "Bỏ: nút mạng xã hội của theme — chân trang mới có liên kết mạng xã hội",
  share: "Bỏ: nút chia sẻ của theme",
  logo: "Bỏ: logo của theme (đầu trang mới có logo)",
  sidebarmenu: "Bỏ: menu bên của theme (trang FAQ giữ nội dung câu hỏi)",
  l: "Không phải shortcode: nằm trong mã Google Tag Manager dán tay vào nội dung (thẻ script bị loại khi làm sạch)",
};

type Dong = { loai: string; wpId: number; slug: string; boCuc: string[]; chuaXuLy: string[]; ghiChu: string[] };
const ds = new Map<string, Dong>();

/** `thatBai`: lần mở rộng shortcode không thành (tệp/khối thiếu) — luôn là "chưa xử lý" (Codex P5-04). */
export function ghiShortcode(loai: string, wpId: number, slug: string, shortcode: string[], thatBai: string[] = [], daBo: string[] = [], tepHong: string[] = []) {
  const ten = [...new Set(shortcode)];
  if (!ten.length && !thatBai.length && !daBo.length && !tepHong.length) return;
  const boCuc = ten.filter((x) => BO_CUC.test(x) || DA_CHUYEN.has(x));
  const khac = ten.filter((x) => !BO_CUC.test(x) && !DA_CHUYEN.has(x));
  // Một dòng mỗi tài liệu (chạy hai lượt T070 thì giữ kết quả lượt sau).
  ds.set(`${loai}:${wpId}`, {
    loai,
    wpId,
    slug,
    boCuc,
    chuaXuLy: [...thatBai, ...khac.filter((x) => !BO_CO_QUYET_DINH[x])],
    ghiChu: [
      ...khac.filter((x) => BO_CO_QUYET_DINH[x]).map((x) => `${x}: ${BO_CO_QUYET_DINH[x]}`),
      ...(daBo.length ? [`Bỏ ${daBo.join(" ")}: attachment không còn trong WordPress (đã xóa trên web cũ, ở đó cũng không hiện)`] : []),
      ...(tepHong.length ? [`Bỏ ${tepHong.length} tham chiếu tệp 404 sẵn trên web cũ: ${tepHong.join(" ")}`] : []),
    ],
  });
}

export function demChuaXuLy(): number {
  return [...ds.values()].filter((d) => d.chuaXuLy.length).length;
}

export function vietBaoCaoHtml(): string {
  const f = path.resolve("du-lieu/bao-cao/html.csv");
  mkdirSync(path.dirname(f), { recursive: true });
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const dong = [...ds.values()].map((d) => [d.loai, String(d.wpId), d.slug, d.chuaXuLy.length ? "chua-xu-ly" : "da-xu-ly", d.chuaXuLy.join(" "), d.boCuc.join(" "), d.ghiChu.join(" | ")].map(q).join(","));
  writeFileSync(f, `﻿${["loai", "wp_id", "slug", "trang_thai", "shortcode_chua_xu_ly", "shortcode_bo_cuc", "ghi_chu"].join(",")}\n${dong.join("\n")}\n`, "utf8");
  return f;
}
