/**
 * Tìm kiếm toàn site (T108, FR-014, FR-018): không phân biệt dấu, hoa thường, khoảng trắng, dấu gạch ("h 2" = "H2",
 * "vc2" = "VC2"). Khớp đúng mã/từ đứng trước, rồi bắt đầu bằng, rồi chứa. Sản phẩm trước, bài viết sau.
 * Chỉ mục: sản phẩm và bài đã xuất bản (quyền khách), đệm theo tag `tim-kiem`, tự làm mới ≤ 1 phút.
 */
import config from "@payload-config";
import { cacheLife, cacheTag } from "next/cache";
import { getPayload } from "payload";

import { tag } from "./revalidate";

export function chuanHoaTim(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

type MucTim = { loai: "san-pham" | "bai-viet"; ten: string; slug: string; ma?: string | null; tu: string[]; gon: string };

async function chiMuc(): Promise<MucTim[]> {
  "use cache";
  cacheTag(tag.timKiem);
  cacheLife("minutes");
  const payload = await getPayload({ config });
  const [sp, bai] = await Promise.all([
    payload.find({ collection: "san-pham", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { ten: true, slug: true, ma: true } }),
    payload.find({ collection: "bai-viet", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { tieuDe: true, slug: true } }),
  ]);
  const muc = (loai: MucTim["loai"], ten: string, slug: string, ma?: string | null): MucTim => {
    const n = chuanHoaTim(`${ten} ${ma ?? ""}`);
    return { loai, ten, slug, ma, tu: n.split(" "), gon: n.replace(/ /g, "") };
  };
  return [
    ...(sp.docs as unknown as { ten: string; slug: string; ma?: string | null }[]).map((x) => muc("san-pham", x.ten, x.slug, x.ma)),
    ...(bai.docs as unknown as { tieuDe: string; slug: string }[]).map((x) => muc("bai-viet", x.tieuDe, x.slug)),
  ];
}

/** Điểm khớp: 3 = đúng một từ/mã, 2 = có từ bắt đầu bằng, 1 = chứa; 0 = không khớp. */
export function diemKhop(m: { tu: string[]; gon: string }, q: string): number {
  const n = chuanHoaTim(q);
  if (!n) return 0;
  const gonQ = n.replace(/ /g, "");
  const tuQ = n.split(" ");
  // Ghép các từ liền nhau của mục để "h 2" khớp từ "h2" và "nova star" khớp "novastar".
  const ghep = new Set<string>();
  for (let i = 0; i < m.tu.length; i++) for (let j = i; j < Math.min(m.tu.length, i + 3); j++) ghep.add(m.tu.slice(i, j + 1).join(""));
  if (ghep.has(gonQ)) return 3;
  if ([...ghep].some((t) => t.startsWith(gonQ))) return 2;
  if (m.gon.includes(gonQ)) return 1;
  // Nhiều từ ở bất kỳ vị trí nào ("khoi 1500w"): chỉ khi mọi từ dài ≥ 2 — từ một ký tự ("h", "2") khớp gần như mọi thứ.
  if (tuQ.length > 1 && tuQ.every((t) => t.length >= 2 && m.gon.includes(t))) return 1;
  return 0;
}

export async function timKiem(q: string): Promise<{ sanPham: MucTim[]; baiViet: MucTim[] }> {
  if (!chuanHoaTim(q)) return { sanPham: [], baiViet: [] };
  const ds = (await chiMuc()).map((m) => ({ m, d: diemKhop(m, q) })).filter((x) => x.d > 0);
  ds.sort((a, b) => b.d - a.d || a.m.ten.localeCompare(b.m.ten, "vi"));
  return {
    sanPham: ds.filter((x) => x.m.loai === "san-pham").slice(0, 40).map((x) => x.m),
    baiViet: ds.filter((x) => x.m.loai === "bai-viet").slice(0, 20).map((x) => x.m),
  };
}
