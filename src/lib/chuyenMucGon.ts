/**
 * Nhãn ngắn cho chuyên mục tin (23/11, người dùng: tên dài như "Giải pháp Màn Hình Led - Đèn Sân Khấu chuyên nghiệp" cần
 * biên tập gọn). Chỉ đổi chữ hiển thị trên tab và thẻ bài; tên đầy đủ trong CMS, tiêu đề trang và đường dẫn giữ nguyên.
 */
const NHAN_GON: Record<string, string> = {
  "giai-phap": "Giải pháp",
  "hoat-dong-doanh-nghiep": "Hoạt động doanh nghiệp",
  "tin-tuc-khac": "Tin khác",
};

export function nhanChuyenMuc(ten: string, slug?: string | null): string {
  if (slug && NHAN_GON[slug]) return NHAN_GON[slug];
  const t = ten.trim();
  // Tên dài kiểu "A - B": lấy vế đầu; còn dài quá 32 ký tự thì cắt ở ranh giới từ.
  const dau = t.split(/\s+[-–|]\s+/)[0];
  if (dau.length <= 32) return dau;
  return dau.slice(0, 32).replace(/\s+\S*$/, "") + "…";
}
