/**
 * Mô tả trang tự sinh khi biên tập chưa nhập "Mô tả SEO" (rà soát 07/12 mục 9: 12 trang thiếu meta description).
 * Chỉ dùng cho trang thường, bài viết, công trình, chuyên mục — KHÔNG dùng cho sản phẩm (thông số phải qua phép chiếu công khai).
 */
const GIOI_HAN = 155;

const giaiMa = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

/** Cắt ở ranh giới từ, tối đa `gioiHan` ký tự, thêm "…" khi bị cắt. */
export function catMoTa(chu: string, gioiHan = GIOI_HAN): string {
  const s = chu.replace(/\s+/g, " ").trim();
  if (s.length <= gioiHan) return s;
  const cat = s.slice(0, gioiHan - 1);
  const o = cat.lastIndexOf(" ");
  // Bỏ số thứ tự mồ côi ở cuối ("…như sau: 1.") trước dấu "…".
  return `${(o > gioiHan * 0.6 ? cat.slice(0, o) : cat).replace(/\s+\d+[.)]?$/, "").replace(/[\s,;:.–-]+$/, "")}…`;
}

/** Đoạn văn đầu của nội dung HTML (bỏ tiêu đề h1–h6, script, style, bảng), đủ dài thì cắt ~155 ký tự; quá ngắn trả null. */
export function moTaTuHtml(html: string | null | undefined): string | null {
  if (!html) return null;
  const chu = giaiMa(
    html
      .replace(/<(script|style|table|figure|h[1-6])\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  );
  const s = chu.replace(/\s+/g, " ").trim();
  return s.length >= 50 ? catMoTa(s) : null;
}

/** Chuyên mục chưa có mô tả: câu ngắn theo tên. */
export const moTaChuyenMuc = (ten: string) => `Tin tức và bài viết mục ${ten} của SKV Lighting: màn hình LED, đèn sân khấu, thiết bị hiệu ứng.`;
