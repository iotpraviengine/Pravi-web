/** Đường dẫn từ tên tiếng Việt: bỏ dấu, đ → d, chữ thường, gạch ngang (ví dụ "Bộ xử lý H5" → "bo-xu-ly-h5"). */
export function taoSlug(ten: string): string {
  return ten
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}
