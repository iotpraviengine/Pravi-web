/**
 * Tìm kiếm toàn site (T108, FR-014, FR-018; làm lại 23/11 — quy tắc tách từ, mã model và xếp hạng ở src/lib/timKiemLoi.ts).
 * Chỉ mục: sản phẩm và bài đã xuất bản (quyền khách), đệm theo tag `tim-kiem`, tự làm mới ≤ 1 phút và làm mới ngay khi
 * sản phẩm, bài, hãng, nhóm đổi (xuất bản, đổi slug, gỡ, thùng rác, khôi phục — hook `lamMoiTimKiem`).
 * Sản phẩm: tên + mã, hãng + nhóm, mô tả ngắn, thông số ĐÃ ĐỐI CHIẾU (khách chỉ đọc được hàng đã đối chiếu — field hook của
 * SanPham). Bài: tiêu đề, tóm tắt, nội dung. Tổng và phân trang tính trên mọi mục khớp.
 * Không dùng @payloadcms/plugin-search: plugin chép tài liệu sang một collection riêng bằng quyền hệ thống, dễ lọt bản nháp,
 * thông số chưa đối chiếu và mục trong thùng rác; chỉ mục ở đây đọc bằng quyền khách nên không thể lọt.
 */
import config from "@payload-config";
import { cacheLife, cacheTag } from "next/cache";
import { getPayload } from "payload";

import { tag } from "./revalidate";
import { cham, dungMuc, mucBai, mucSanPham, tachTruong, tachTruyVan, xepHang, type BaiTho, type MucChiMuc, type MucTho, type SpTho, type TruongDai } from "./timKiemLoi";

export { chuanHoaTim } from "./timKiemLoi";

async function chiMucTho(): Promise<{ taoLuc: number; muc: MucTho[] }> {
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
      select: { ten: true, slug: true, ma: true, thuongHieu: true, nhomChinh: true, nhom: true, moTaNgan: true, thongSo: true },
    }),
    payload.find({
      collection: "bai-viet",
      limit: 0,
      pagination: false,
      depth: 0,
      overrideAccess: false,
      select: { tieuDe: true, slug: true, tomTat: true },
    }),
  ]);
  return {
    taoLuc: Date.now(),
    muc: [...(sp.docs as unknown as SpTho[]).filter((x) => x.slug && x.ten).map(mucSanPham), ...(bai.docs as unknown as BaiTho[]).filter((x) => x.slug && x.tieuDe).map(mucBai)],
  };
}

/**
 * Nội dung bài (≈ 7 MB HTML, đọc mất 1–2 s) đệm riêng, làm mới theo giờ: tag `tim-kiem` vẫn làm mới ngay khi bài đổi, nên
 * không cần đọc lại cả nghìn bài mỗi phút như phần tên/tóm tắt.
 */
async function noiDungBai(): Promise<{ taoLuc: number; theoId: Record<number, TruongDai> }> {
  "use cache";
  cacheTag(tag.timKiem);
  cacheLife("hours");
  const payload = await getPayload({ config });
  const r = await payload.find({ collection: "bai-viet", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { noiDung: true } });
  const theoId: Record<number, TruongDai> = {};
  for (const x of r.docs as unknown as { id: number; noiDung?: string | null }[]) theoId[Number(x.id)] = mucBai({ id: x.id, tieuDe: "", slug: "", noiDung: x.noiDung }).chiTiet!;
  return { taoLuc: Date.now(), theoId };
}

/** Bản đã dựng (tập từ, mã) của lần đệm gần nhất — dựng lại khi đệm làm mới (taoLuc đổi), không dựng mỗi lượt tìm. */
let daDung: { khoa: string; muc: MucChiMuc[] } | null = null;
async function chiMuc(): Promise<MucChiMuc[]> {
  const [tho, nd] = await Promise.all([chiMucTho(), noiDungBai()]);
  const khoa = `${tho.taoLuc}:${nd.taoLuc}`;
  if (daDung?.khoa !== khoa) daDung = { khoa, muc: tho.muc.map((x) => dungMuc(x.loai === "bai-viet" ? { ...x, chiTiet: nd.theoId[x.id] } : x)) };
  return daDung.muc;
}

export type KetQuaTim = { id: number; slug: string; ten: string; diem: number };

/** Toàn bộ kết quả đã xếp hạng (không cắt) — trang tự phân trang. */
export async function timKiem(q: string): Promise<{ sanPham: KetQuaTim[]; baiViet: KetQuaTim[] }> {
  if (!tachTruyVan(q).tu.length) return { sanPham: [], baiViet: [] };
  const kq = xepHang(await chiMuc(), q);
  const ra = (ds: typeof kq.sanPham) => ds.map((x) => ({ id: x.m.id, slug: x.m.slug, ten: x.m.tenGoc, diem: x.d }));
  return { sanPham: ra(kq.sanPham), baiViet: ra(kq.baiViet) };
}

/**
 * Điểm theo dạng cũ { tu, gon, phu } — giữ cho các kiểm thử cũ (tests/unit/boLocSanPham.test.ts). `tu` là tên đã chuẩn hóa,
 * `phu` gộp hãng/nhóm/thông số.
 */
export function diemTong(m: { tu: string[]; gon?: string; phu?: { tu: string[] } }, q: string): number {
  const ten = m.tu.join(" ");
  return cham({ loai: "san-pham", id: 0, slug: "", tenGoc: ten, ten: tachTruong(ten), phanLoai: m.phu ? tachTruong(m.phu.tu.join(" ")) : undefined }, tachTruyVan(q));
}
