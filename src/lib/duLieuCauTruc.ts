/**
 * JSON-LD dùng chung (T083, FR-012). Trang sản phẩm (Product + BreadcrumbList), bài (Article/NewsArticle), nhóm và chuyên mục
 * (CollectionPage) dựng nút riêng trong mẫu trang; ở đây là nút doanh nghiệp + website, gắn trên trang chủ và được bài viết
 * tham chiếu bằng `@id`. Chỉ ghi điều đã có trong global LienHe — không thêm giờ mở cửa, đánh giá, toạ độ chưa xác minh.
 */
import type { LienHeDuLieu } from "@/globals/LienHe";

import { absolute, siteUrl } from "./site";

export const ID_TO_CHUC = `${siteUrl}/#to-chuc`;
export const ID_WEBSITE = `${siteUrl}/#website`;

/** Tham chiếu ngắn tới doanh nghiệp (publisher của bài, người bán…). */
export const thamChieuToChuc = { "@type": "Organization", "@id": ID_TO_CHUC, name: "SKV Lighting", url: absolute("/") } as const;

export function nutToChuc(lh: Pick<LienHeDuLieu, "hotline" | "email"> & { vanPhong?: string | null }) {
  return {
    "@type": ["Organization", "LocalBusiness"],
    "@id": ID_TO_CHUC,
    name: "SKV Lighting",
    url: absolute("/"),
    logo: absolute("/images/brand/skv-logo-cam.png"),
    image: absolute("/images/brand/skv-logo-cam.png"),
    ...(lh.hotline ? { telephone: lh.hotline } : {}),
    ...(lh.email ? { email: lh.email } : {}),
    ...(lh.vanPhong ? { address: { "@type": "PostalAddress", streetAddress: lh.vanPhong, addressCountry: "VN" } } : {}),
    areaServed: "VN",
  };
}

/** Website + ô tìm kiếm (Sitelinks search box) trỏ tới /tim-kiem/. */
export function nutWebsite() {
  return {
    "@type": "WebSite",
    "@id": ID_WEBSITE,
    name: "SKV Lighting",
    url: absolute("/"),
    inLanguage: "vi-VN",
    publisher: { "@id": ID_TO_CHUC },
    potentialAction: { "@type": "SearchAction", target: `${siteUrl}/tim-kiem/?q={search_term_string}`, "query-input": "required name=search_term_string" },
  };
}
