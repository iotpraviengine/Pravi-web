/**
 * Logo hãng cho nền tối: logo tải lên trong CMS (ThuongHieu.logoNenToi) trước, rồi logo của bản duyệt trang chủ
 * (public/trang-chu/logo/<slug>.png — 10 hãng đối tác). Không có thì trả null, nơi hiển thị viết tên hãng bằng chữ.
 */
const LOGO_BAN_DUYET = new Set(["boe", "g-energy", "novastar", "pixelhue", "ledman", "muxwave", "gloshine", "yellow-river", "djpower", "magnimage", "filmbase"]);

export function logoHang(slug: string, logoNenToi?: unknown): string | null {
  if (logoNenToi && typeof logoNenToi === "object" && "url" in logoNenToi && typeof (logoNenToi as { url?: unknown }).url === "string") {
    return (logoNenToi as { url: string }).url;
  }
  const goc = slug.replace(/-mled$/, "");
  if (goc === "skv") return "/images/brand/skv-logo-trang.svg"; // logo elip mới (26/11), bản trắng cho nền tối
  return LOGO_BAN_DUYET.has(goc) ? `/trang-chu/logo/${goc}.png` : null;
}
