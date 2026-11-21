/**
 * Tìm kiếm toàn site (T108, FR-014, FR-018): không phân biệt dấu, hoa thường, khoảng trắng, dấu gạch ("h 2" = "H2",
 * "vc2" = "VC2"). Khớp đúng mã/từ đứng trước, rồi bắt đầu bằng, rồi chứa. Sản phẩm trước, bài viết sau.
 * Chỉ mục: sản phẩm và bài đã xuất bản (quyền khách), đệm theo tag `tim-kiem`, tự làm mới ≤ 1 phút và làm mới ngay khi
 * sản phẩm, bài, hãng, nhóm đổi (xuất bản, đổi slug, gỡ, thùng rác, khôi phục — hook `lamMoiTimKiem`).
 * T080: sản phẩm tìm được theo tên, mã, hãng, nhóm và thông số ĐÃ ĐỐI CHIẾU (khách chỉ đọc được hàng đã đối chiếu — field
 * hook của SanPham); bài theo tiêu đề. Khớp ở tên/mã luôn xếp trên khớp ở hãng, nhóm, thông số.
 * Không dùng @payloadcms/plugin-search: plugin chép tài liệu sang một collection riêng bằng quyền hệ thống, dễ lọt bản nháp,
 * thông số chưa đối chiếu và mục trong thùng rác; chỉ mục ở đây đọc bằng quyền khách nên không thể lọt.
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

type Khop = { tu: string[]; gon: string };
type MucTim = { loai: "san-pham" | "bai-viet"; ten: string; slug: string; ma?: string | null; tu: string[]; gon: string; phu?: Khop };

const khop = (s: string): Khop => {
  const n = chuanHoaTim(s);
  return { tu: n ? n.split(" ") : [], gon: n.replace(/ /g, "") };
};
const tenCua = (x: unknown): string => (x && typeof x === "object" && "ten" in x ? String((x as { ten?: unknown }).ten ?? "") : "");

async function chiMuc(): Promise<MucTim[]> {
  "use cache";
  cacheTag(tag.timKiem);
  cacheLife("minutes");
  const payload = await getPayload({ config });
  const [sp, bai] = await Promise.all([
    payload.find({
      collection: "san-pham",
      limit: 0,
      pagination: false,
      depth: 1,
      overrideAccess: false,
      select: { ten: true, slug: true, ma: true, thuongHieu: true, nhomChinh: true, nhom: true, thongSo: true },
    }),
    payload.find({ collection: "bai-viet", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { tieuDe: true, slug: true } }),
  ]);
  const muc = (loai: MucTim["loai"], ten: string, slug: string, ma?: string | null, phu?: string): MucTim => {
    const n = chuanHoaTim(`${ten} ${ma ?? ""}`);
    return { loai, ten, slug, ma, tu: n.split(" "), gon: n.replace(/ /g, ""), ...(phu ? { phu: khop(phu) } : {}) };
  };
  type SpTim = { ten: string; slug: string; ma?: string | null; thuongHieu?: unknown; nhomChinh?: unknown; nhom?: unknown[] | null; thongSo?: { ten?: string; giaTri?: string; donVi?: string | null; trangThai?: string }[] | null };
  return [
    ...(sp.docs as unknown as SpTim[]).map((x) => {
      // Thông số: chỉ hàng đã đối chiếu (khách vốn chỉ đọc được các hàng này — lọc thêm để chắc chắn).
      const ts = (x.thongSo ?? []).filter((h) => h.trangThai === "da-doi-chieu").map((h) => `${h.ten ?? ""} ${h.giaTri ?? ""} ${h.donVi ?? ""}`);
      const hang = tenCua(x.thuongHieu);
      const phu = [hang === "Chưa rõ hãng" ? "" : hang, tenCua(x.nhomChinh), ...(x.nhom ?? []).map(tenCua), ...ts].filter(Boolean).join(" ");
      return muc("san-pham", x.ten, x.slug, x.ma, phu);
    }),
    ...(bai.docs as unknown as { tieuDe: string; slug: string }[]).map((x) => muc("bai-viet", x.tieuDe, x.slug)),
  ];
}

/** Điểm khớp: 3 = đúng một từ/mã, 2,8 = khớp khi ghép các từ liền nhau, 2 = có từ bắt đầu bằng, 1 = chứa; 0 = không khớp. */
export function diemKhop(m: { tu: string[]; gon: string }, q: string): number {
  const n = chuanHoaTim(q);
  if (!n) return 0;
  const gonQ = n.replace(/ /g, "");
  const tuQ = n.split(" ");
  // Ghép các từ liền nhau của mục để "h 2" khớp từ "h2" và "nova star" khớp "novastar".
  const ghep = new Set<string>();
  for (let i = 0; i < m.tu.length; i++) for (let j = i; j < Math.min(m.tu.length, i + 3); j++) ghep.add(m.tu.slice(i, j + 1).join(""));
  // Dãy từ của truy vấn trùng nguyên một dãy từ liền nhau của mục (cùng cách tách) → 3: "P20" ra PIXELHUE P20, "P2.0" ra
  // module P2.0. Chỉ khớp khi ghép các từ theo cách tách khác ("p20" với "p2" + "0") → 2,8 (Fable P7-03).
  for (let i = 0; i + tuQ.length <= m.tu.length; i++) if (tuQ.every((t, j) => m.tu[i + j] === t)) return 3;
  if (ghep.has(gonQ)) return 2.8;
  if ([...ghep].some((t) => t.startsWith(gonQ))) return 2;
  if (m.gon.includes(gonQ)) return 1;
  // Nhiều từ ở bất kỳ vị trí nào ("khoi 1500w"): chỉ khi mọi từ dài ≥ 2 — từ một ký tự ("h", "2") khớp gần như mọi thứ.
  if (tuQ.length > 1 && tuQ.every((t) => t.length >= 2 && m.gon.includes(t))) return 1;
  return 0;
}

/** Điểm tổng: khớp tên/mã (4–6) luôn trên khớp phần phụ — hãng, nhóm, thông số (0,1–0,3). */
export function diemTong(m: { tu: string[]; gon: string; phu?: Khop }, q: string): number {
  const d = diemKhop(m, q);
  if (d > 0) return 3 + d;
  const n = chuanHoaTim(q);
  // Phần phụ chỉ xét khi truy vấn dài ≥ 2 ký tự (gõ "5", "m" không kéo theo hàng loạt thông số) — P7-09.
  if (!m.phu || n.replace(/ /g, "").length < 2) return 0;
  const p = diemKhop(m.phu, q);
  if (p > 0) return p / 10;
  // "hãng + mã" ("novastar h2", "boe p1.25"): mỗi từ có mặt ở tên hoặc phần phụ — điểm thấp nhất (P7-04).
  const tuQ = n.split(" ");
  const gop = `${m.gon} ${m.phu.gon}`;
  return tuQ.length > 1 && tuQ.every((t) => t.length >= 2 && gop.includes(t)) ? 0.05 : 0;
}

export async function timKiem(q: string): Promise<{ sanPham: MucTim[]; baiViet: MucTim[] }> {
  if (!chuanHoaTim(q)) return { sanPham: [], baiViet: [] };
  const ds = (await chiMuc()).map((m) => ({ m, d: diemTong(m, q) })).filter((x) => x.d > 0);
  ds.sort((a, b) => b.d - a.d || a.m.ten.localeCompare(b.m.ten, "vi"));
  return {
    sanPham: ds.filter((x) => x.m.loai === "san-pham").slice(0, 40).map((x) => x.m),
    baiViet: ds.filter((x) => x.m.loai === "bai-viet").slice(0, 20).map((x) => x.m),
  };
}
