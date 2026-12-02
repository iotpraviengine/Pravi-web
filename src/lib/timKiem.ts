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
import { phienBanChiMuc, trangThaiChiMuc } from "./timKiemPhienBan";
import { cham, dungMuc, mucBai, mucSanPham, tachTruong, tachTruyVan, xepHang, type BaiTho, type MucChiMuc, type MucTho, type SpTho, type TruongDai } from "./timKiemLoi";

export { chuanHoaTim } from "./timKiemLoi";

/**
 * Đệm (02/12, Mạnh: "load trang tìm kiếm lâu"): dựng chỉ mục mất 2–6 s (đọc 538 sản phẩm kèm thông số). Trước đây hết hạn sau
 * 1 giờ không ai tìm → khách đầu tiên chờ dựng lại. Nay: làm mới sau 6 giờ, hết hạn hẳn sau 30 ngày (khách nhận bản giữ trong bộ
 * nhớ, xem chiMuc); sửa sản phẩm/bài vẫn xóa ngay qua tag `tim-kiem` (lamMoi) và lamMoi dựng sẵn lại ngay sau đó.
 */
const DEM_CHI_MUC = { stale: 300, revalidate: 6 * 60 * 60, expire: 60 * 60 * 24 * 30 };

async function chiMucTho(): Promise<{ taoLuc: number; muc: MucTho[] }> {
  "use cache";
  cacheTag(tag.timKiem);
  cacheLife(DEM_CHI_MUC);
  const payload = await getPayload({ config });
  // depth 0 + tra tên hãng/nhóm riêng: depth 1 kéo cả tài liệu hãng/nhóm vào từng sản phẩm (5,2 MB, chậm hơn ~0,7 s).
  const [sp, bai, hang, nhom] = await Promise.all([
    payload.find({
      collection: "san-pham",
      limit: 0,
      pagination: false,
      depth: 0,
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
    payload.find({ collection: "thuong-hieu", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { ten: true } }),
    payload.find({ collection: "nhom-san-pham", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { ten: true } }),
  ]);
  const hangTen = new Map((hang.docs as unknown as { id: number; ten?: string }[]).map((x) => [`${x.id}`, { ten: x.ten ?? "" }]));
  const nhomTen = new Map((nhom.docs as unknown as { id: number; ten?: string }[]).map((x) => [`${x.id}`, { ten: x.ten ?? "" }]));
  const tra = (m: Map<string, { ten: string }>, v: unknown) => (v == null ? null : typeof v === "object" ? v : (m.get(`${v}`) ?? null));
  return {
    taoLuc: Date.now(),
    muc: [
      ...(sp.docs as unknown as SpTho[])
        .filter((x) => x.slug && x.ten)
        .map((x) => mucSanPham({ ...x, thuongHieu: tra(hangTen, x.thuongHieu), nhomChinh: tra(nhomTen, x.nhomChinh), nhom: (x.nhom ?? []).map((v) => tra(nhomTen, v)) })), ...(bai.docs as unknown as BaiTho[]).filter((x) => x.slug && x.tieuDe).map(mucBai)],
  };
}

/**
 * Nội dung bài (≈ 7 MB HTML, đọc mất 1–2 s) đệm riêng, làm mới theo giờ: tag `tim-kiem` vẫn làm mới ngay khi bài đổi, nên
 * không cần đọc lại cả nghìn bài mỗi phút như phần tên/tóm tắt.
 */
async function noiDungBai(): Promise<{ taoLuc: number; theoId: Record<number, TruongDai> }> {
  "use cache";
  cacheTag(tag.timKiem);
  cacheLife(DEM_CHI_MUC);
  const payload = await getPayload({ config });
  const r = await payload.find({ collection: "bai-viet", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { noiDung: true } });
  const theoId: Record<number, TruongDai> = {};
  for (const x of r.docs as unknown as { id: number; noiDung?: string | null }[]) theoId[Number(x.id)] = mucBai({ id: x.id, tieuDe: "", slug: "", noiDung: x.noiDung }).chiTiet!;
  return { taoLuc: Date.now(), theoId };
}

/** Dựng chỉ mục từ hai bản đệm (tách từ, mã) — chậm 2–7 s khi bản đệm phải đọc lại CSDL. */
async function dungChiMuc(): Promise<MucChiMuc[]> {
  const [tho, nd] = await Promise.all([chiMucTho(), noiDungBai()]);
  return tho.muc.map((x) => dungMuc(x.loai === "bai-viet" ? { ...x, chiTiet: nd.theoId[x.id] } : x));
}

/**
 * Bản chỉ mục giữ trong bộ nhớ tiến trình (02/12, Mạnh: "tìm nguyên nhân" lượt tìm đầu chậm 6,5 s trên moi). Đo được: "use cache"
 * quá hạn `revalidate` thì lượt gọi kế tiếp ĐỨNG CHỜ dựng lại (local 2,35 s, moi ~6,5 s), không phục vụ bản cũ. Nên:
 * - có bản trong bộ nhớ, cùng phiên bản → trả ngay; bản cũ hơn 6 giờ → dựng lại Ở NỀN sau 2 s (một lượt một lúc). Dựng lại tốn
 *   1,5–2,5 s CPU và chặn các lượt khác trong lúc đó (đo local), nên không dựng định kỳ dày: dữ liệu chỉ đổi qua Payload, mỗi
 *   lần đổi lamMoi đã báo (phiên bản) và dựng sẵn; 6 giờ chỉ để đón thay đổi ngoài tiến trình (script nhập);
 * - sản phẩm/bài đổi (lamMoi tăng phiên bản) → bỏ bản đang giữ, lượt kế tiếp dựng lại (lamMoi đã gọi dựng sẵn ngay sau đó);
 * - chưa có bản (vừa khởi động) → dựng và chờ (script deploy làm nóng trước).
 */
const TUOI_LAM_MOI = 6 * 60 * 60 * 1000;
type Giu = { pb: number; luc: number; muc: MucChiMuc[] };
const tt = trangThaiChiMuc() as { phienBan: number; giu: Giu | null; dangDung: Promise<MucChiMuc[]> | null };
function dungLai(): Promise<MucChiMuc[]> {
  if (!tt.dangDung) {
    const pb = phienBanChiMuc();
    tt.dangDung = dungChiMuc()
      .then((muc) => {
        if (pb === phienBanChiMuc()) tt.giu = { pb, luc: Date.now(), muc };
        return muc;
      })
      .finally(() => {
        tt.dangDung = null;
      });
  }
  return tt.dangDung;
}
async function chiMuc(): Promise<MucChiMuc[]> {
  const giu = tt.giu;
  if (giu && giu.pb === phienBanChiMuc()) {
    if (Date.now() - giu.luc > TUOI_LAM_MOI && !tt.dangDung) {
      giu.luc = Date.now();
      setTimeout(() => dungLai().catch(() => {}), 2000);
    }
    return giu.muc;
  }
  return dungLai();
}

export type KetQuaTim = { id: number; slug: string; ten: string; diem: number; phu?: string };

/** Toàn bộ kết quả đã xếp hạng (không cắt) — trang tự phân trang. `sua`/`motPhan`: xem KetQuaXep. */
export async function timKiem(q: string): Promise<{ sanPham: KetQuaTim[]; baiViet: KetQuaTim[]; sua?: string; motPhan?: boolean }> {
  if (!tachTruyVan(q).tu.length) return { sanPham: [], baiViet: [] };
  const kq = xepHang(await chiMuc(), q);
  const ra = (ds: typeof kq.sanPham) => ds.map((x) => ({ id: x.m.id, slug: x.m.slug, ten: x.m.tenGoc, diem: x.d, phu: x.m.phuGoc }));
  return { sanPham: ra(kq.sanPham), baiViet: ra(kq.baiViet), sua: kq.sua, motPhan: kq.motPhan };
}

/**
 * Điểm theo dạng cũ { tu, gon, phu } — giữ cho các kiểm thử cũ (tests/unit/boLocSanPham.test.ts). `tu` là tên đã chuẩn hóa,
 * `phu` gộp hãng/nhóm/thông số.
 */
export function diemTong(m: { tu: string[]; gon?: string; phu?: { tu: string[] } }, q: string): number {
  const ten = m.tu.join(" ");
  return cham({ loai: "san-pham", id: 0, slug: "", tenGoc: ten, ten: tachTruong(ten), phanLoai: m.phu ? tachTruong(m.phu.tu.join(" ")) : undefined }, tachTruyVan(q));
}
