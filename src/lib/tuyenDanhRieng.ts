/**
 * Tuyến cố định và tuyến dành riêng (T013) — một chỗ duy nhất, theo contracts/duong-dan.md.
 * Bảng Đường dẫn không nhận slug trùng danh sách này; công cụ quét URL đối chiếu theo danh sách này.
 */

/** Tuyến cố định ĐÃ có trang trong src/app/(site). Chỉ thêm vào đây khi trang đã dựng. */
export const TUYEN_CO_DINH_DA_DUNG: readonly string[] = ["", "khong-tim-thay", "lien-he", "lien-he/da-nhan", "tin-tuc", "cong-trinh", "san-pham", "bao-gia", "tai-nguyen", "tim-kiem", "xem-truoc", "so-do-trang"];

/** Tuyến cố định sẽ có (đã hứa trong hợp đồng) — dành trước, không slug nào được dùng. */
export const TUYEN_CO_DINH_DU_KIEN: readonly string[] = [];

/** Đoạn đầu dành riêng cho hệ thống. */
// Thư mục tĩnh trong public/ và tệp hệ thống của Next: proxy bỏ qua chúng (src/proxy.ts matcher), nên slug ở đây sẽ 404 —
// dành riêng để CMS từ chối (Codex P8 lượt 2).
export const TIEN_TO_HE_THONG: readonly string[] = [
  "admin", "api", "_next", "wp-content", "media", "images", "trang-chu", "videos",
  "robots.txt", "sitemap.xml", "llms.txt", "favicon.ico", "icon.png", "apple-icon.png",
];

/** Slug (đã chuẩn hóa, không "/" đầu cuối) có bị dành riêng không. */
export function laTuyenDanhRieng(slug: string): boolean {
  const dau = slug.split("/")[0];
  return (
    TIEN_TO_HE_THONG.includes(dau) ||
    TUYEN_CO_DINH_DA_DUNG.includes(slug) ||
    TUYEN_CO_DINH_DU_KIEN.includes(slug)
  );
}

/** Proxy cho qua (200) các tuyến cố định đã dựng. */
export function laTuyenCoDinhDaDung(khoa: string): boolean {
  return TUYEN_CO_DINH_DA_DUNG.includes(khoa);
}
