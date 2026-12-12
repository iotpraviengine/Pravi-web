import config from "@payload-config";
import { cacheLife, cacheTag } from "next/cache";
import { getPayload } from "payload";

import { duongDanChuan } from "./chuanHoaUrl";
import { ganLienKetSanPham, taoBoKhop, type SpLienKet } from "./lienKetSanPham";
import { tag } from "./revalidate";

/** Danh sách sản phẩm công khai (tên, slug, tên hãng) cho bộ gắn link trong bài. Đổi sản phẩm → tag tìm kiếm làm mới. */
async function docSanPhamLienKet(): Promise<SpLienKet[]> {
  "use cache";
  cacheTag(tag.timKiem, tag.danhSach("san-pham"));
  cacheLife("minutes");
  const payload = await getPayload({ config });
  const [spR, hangR] = await Promise.all([
    payload.find({ collection: "san-pham", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { ten: true, slug: true, thuongHieu: true } }),
    payload.find({ collection: "thuong-hieu", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { ten: true } }),
  ]);
  const hang = new Map((hangR.docs as unknown as { id: number; ten: string }[]).map((h) => [h.id, h.ten]));
  return (spR.docs as unknown as { ten?: string; slug?: string; thuongHieu?: number | { id: number } | null }[])
    .filter((s) => s.ten && s.slug)
    .map((s) => ({ ten: s.ten!, slug: s.slug!, hang: hang.get(typeof s.thuongHieu === "object" && s.thuongHieu ? s.thuongHieu.id : Number(s.thuongHieu)) ?? null }));
}

let nho: { khoa: string; bo: ReturnType<typeof taoBoKhop> } | null = null;

/** Gắn link sản phẩm vào HTML thân bài (lần nhắc đầu mỗi sản phẩm). Lỗi đọc kho → trả nguyên bài. */
export async function ganLienKetSanPhamVaoBai(html: string): Promise<string> {
  if (!html) return html;
  try {
    const ds = await docSanPhamLienKet();
    const khoa = ds.map((s) => `${s.slug}|${s.ten}|${s.hang ?? ""}`).join("\n");
    if (nho?.khoa !== khoa) nho = { khoa, bo: taoBoKhop(ds) };
    return ganLienKetSanPham(html, nho.bo, duongDanChuan).html;
  } catch {
    return html;
  }
}
