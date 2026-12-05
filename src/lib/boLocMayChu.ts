/**
 * Đọc dữ liệu cho bộ lọc sản phẩm (máy chủ) — dùng chung cho /san-pham/ và trang nhóm.
 *
 * - Mọi sản phẩm đã xuất bản (quyền khách), chỉ các trường lọc, MỘT lần; lọc và đếm trong bộ nhớ. Trang nhóm khoanh phạm vi
 *   trong bộ nhớ bằng đúng quy tắc `dieuKienSanPham` (thuocNhom).
 * - Thuộc tính thông số: `SanPham.boLoc` (đọc bằng context `docBoLoc`) chỉ dùng để biết sản phẩm nào CÓ hàng lọc được; giá
 *   trị lấy lại từ thông số còn hợp lệ lúc đọc (P7-02) qua `suyThuocTinh` — đọc đủ mọi bước điểm ảnh của model nhiều bước.
 *   Đọc thông số cho cả 500+ sản phẩm mất 1–3 giây (hook kiểm nguồn từng hàng), nên chỉ đọc cho nhóm ứng viên này.
 * - Bộ nhớ đệm như chỉ mục tìm kiếm (src/lib/timKiem.ts): tag `tim-kiem` — làm mới khi sản phẩm, nhóm, hãng, tài liệu nguồn
 *   đổi (vongDoiUrl, ThuongHieu, TaiLieu) — và tối đa vài phút. Mỗi lần đổi ô lọc không phải đọc lại DB.
 * - Hãng: theo thứ tự `thuTu` (hãng chính trước — sếp 21/11), bỏ "chưa rõ hãng", chỉ hãng có sản phẩm trong phạm vi; bản ghi
 *   trùng tên khi so không phân biệt hoa thường gộp làm một lựa chọn.
 */
import config from "@payload-config";
import { cacheLife, cacheTag } from "next/cache";
import { getPayload } from "payload";

import { trongPhamVi, type HangLoc, type NguCanh, type SpLoc } from "./boLocSanPham";
import type { CayNhom } from "./cayNhom";
import { khoaHang, suyThuocTinh } from "./chuanHoaBoLoc";
import { HO_SO_LOC, suyThuocTinhTheoLoai } from "./hoSoLoc";
import { tag } from "./revalidate";
import type { HangThongSo } from "./thongSoCongKhai";

type Ref = number | string | { id: number | string } | null | undefined;
const so = (x: Ref) => (x && typeof x === "object" ? Number(x.id) : Number(x));

async function docTho(): Promise<{ ds: SpLoc[]; hang: { id: number; ten: string; slug: string }[] }> {
  "use cache";
  cacheTag(tag.timKiem);
  cacheLife("minutes");
  const payload = await getPayload({ config });
  const [spR, hangR, nhomR] = await Promise.all([
    payload.find({
      collection: "san-pham",
      limit: 0,
      pagination: false,
      depth: 0,
      overrideAccess: false,
      context: { docBoLoc: true },
      select: { ten: true, nhomChinh: true, nhom: true, thuongHieu: true, boLoc: true },
    }),
    payload.find({ collection: "thuong-hieu", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { ten: true, slug: true }, sort: ["thuTu", "ten"] }),
    payload.find({ collection: "nhom-san-pham", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { slug: true, cha: true } }),
  ]);
  // Hồ sơ lọc theo loại (05/12, src/lib/hoSoLoc.ts): nhóm của mọi hồ sơ và nhóm cháu — sản phẩm có nhóm chính ở đây cần đọc thông số.
  const nhomDs = (nhomR.docs as unknown as { id: number; slug: string; cha?: Ref }[]).map((n) => ({ id: Number(n.id), slug: n.slug, cha: n.cha ? so(n.cha) : null }));
  const nhomHoSo = new Set<number>();
  const them = (id: number) => {
    nhomHoSo.add(id);
    for (const c of nhomDs) if (c.cha === id && !nhomHoSo.has(c.id)) them(c.id);
  };
  for (const n of nhomDs) if (HO_SO_LOC.some((hs) => hs.nhom.includes(n.slug))) them(n.id);
  type Tho = { id: number; ten: string; nhomChinh?: Ref; nhom?: Ref[] | null; thuongHieu?: Ref; boLoc?: { trongNhaNgoaiTroi?: string | null; buocDiemAnh?: number | null } | null };
  const tho = spR.docs as unknown as Tho[];
  const ungVien = tho.filter((x) => x.boLoc?.trongNhaNgoaiTroi || x.boLoc?.buocDiemAnh || (x.nhomChinh && nhomHoSo.has(so(x.nhomChinh)))).map((x) => Number(x.id));
  const thuocTinh = new Map<number, ReturnType<typeof suyThuocTinh>>();
  const theoLoai = new Map<number, ReturnType<typeof suyThuocTinhTheoLoai>>();
  if (ungVien.length) {
    const r = await payload.find({ collection: "san-pham", where: { id: { in: ungVien } }, limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { thongSo: true, thuongHieu: true } });
    for (const d of r.docs as unknown as { id: number; thongSo?: HangThongSo[] }[]) {
      thuocTinh.set(Number(d.id), suyThuocTinh(d.thongSo));
      theoLoai.set(Number(d.id), suyThuocTinhTheoLoai(d.thongSo));
    }
  }
  const ds: SpLoc[] = tho.map((x) => {
    const tt = thuocTinh.get(Number(x.id));
    return { id: Number(x.id), ten: x.ten, nhomChinh: x.nhomChinh ?? null, nhom: x.nhom ?? null, thuongHieu: x.thuongHieu ?? null, buoc: tt?.buoc ?? [], moiTruong: tt?.moiTruong ?? null, tt: theoLoai.get(Number(x.id)) ?? null };
  });
  const hang = (hangR.docs as unknown as { id: number; ten: string; slug: string }[]).map((h) => ({ id: Number(h.id), ten: h.ten, slug: h.slug }));
  return { ds, hang };
}

/** Dữ liệu lọc của phạm vi (`phamVi`: id nhóm đang xem; null = /san-pham/). `ds` là toàn bộ; tinhBoLoc tự khoanh phạm vi. */
export async function docDuLieuLoc(cay: CayNhom, phamVi: number | null): Promise<{ ds: SpLoc[]; nc: NguCanh }> {
  const { ds, hang } = await docTho();
  const hangTheoSlug = new Map<string, HangLoc>();
  const nc: NguCanh = { cay, hangTheoSlug, phamVi };
  const coSp = new Set(trongPhamVi(ds, nc).map((x) => so(x.thuongHieu)));
  const theoKhoa = new Map<string, HangLoc>();
  for (const h of hang) {
    if (h.slug === "chua-ro-hang" || !coSp.has(h.id)) continue;
    const k = khoaHang(h.ten);
    const co = theoKhoa.get(k);
    if (co) co.ids.push(h.id);
    else {
      const moi = { ids: [h.id], ten: h.ten };
      theoKhoa.set(k, moi);
      hangTheoSlug.set(h.slug, moi);
    }
  }
  return { ds, nc };
}
