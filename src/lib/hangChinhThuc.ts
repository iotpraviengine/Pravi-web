/**
 * Các hãng ở mục Thương hiệu: đúng 11 hãng của mục Thương hiệu trên skv.lighting, theo sườn v5 (tab Sơ đồ trang, chốt 21/11,
 * "không thêm hãng"; người dùng nhắc lại 22/11). Thứ tự và cách viết theo sườn. Menu, chân trang, sơ đồ trang, trang
 * /thuong-hieu/ và ô "Hãng SKV cung cấp" chỉ hiện các hãng này. Hãng khác (SKV, Leyard, Lemass, CZCL, UAD, Glux, Kystar…)
 * vẫn giữ trang và URL cũ, sản phẩm vẫn ghi hãng, chỉ không đưa lên mục Thương hiệu.
 */
export const HANG_MUC_THUONG_HIEU = [
  "novastar",
  "g-energy",
  "pixelhue",
  "ledman",
  "yellow-river",
  "magnimage",
  "filmbase",
  "boe-mled",
  "gloshine",
  "djpower",
  "muxwave",
] as const;

/** Nhóm hãng BOE là boe-mled, bản ghi thương hiệu là boe: so theo gốc. */
const goc = (slug: string) => slug.replace(/-mled$/, "");

/** Vị trí trong danh sách (−1 nếu không thuộc mục Thương hiệu). */
export const thuTuHang = (slug: string) => HANG_MUC_THUONG_HIEU.findIndex((h) => goc(h) === goc(slug));

export const laHangMucThuongHieu = (slug: string) => thuTuHang(slug) >= 0;
