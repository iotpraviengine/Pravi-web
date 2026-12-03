/**
 * Dữ liệu trang Sơ đồ trang (/so-do-trang/, nâng cấp 23/11): MỌI nội dung công khai, cùng nguồn với /sitemap.xml —
 * bảng `duong-dan` (đường dẫn sống, URL chuẩn có "/" cuối) giao với tài liệu khách đọc được (overrideAccess: false: bỏ bản
 * nháp, thùng rác). Không giới hạn số (limit 0, không phân trang) nên xuất bản/gỡ là sơ đồ tự đổi.
 * Mỗi sản phẩm hiện đúng MỘT lần theo nhóm chính (quy tắc dieuKienSanPham), không lặp khi thuộc nhiều nhóm.
 */
import type { Payload } from "payload";

import { CHAN_TRANG_MAC_DINH } from "@/globals/DieuHuong";

import { docCayNhom, type NutNhom } from "./cayNhom";
import { duongDanChuan } from "./chuanHoaUrl";
import { laHangMucThuongHieu, thuTuHang } from "./hangChinhThuc";

export type Lk = { ten: string; href: string };
export type NhomSp = { ten: string; href: string; con: { ten: string; href: string; sp: Lk[] }[]; spRieng: Lk[] };
export type SoDo = {
  nhomSp: NhomSp[];
  spKhac: Lk[];
  hang: (Lk & { dong: Lk[] })[];
  ungDung: Lk[];
  chuyenMuc: { ten: string; href: string | null; slug: string; bai: Lk[] }[];
  baiKhac: Lk[];
  trang: Lk[];
  dem: Record<string, number>;
};

type Ref = number | string | { id: number | string } | null | undefined;
const idCua = (x: Ref) => (x && typeof x === "object" ? Number(x.id) : x == null ? null : Number(x));
const vi = (a: Lk, b: Lk) => a.ten.localeCompare(b.ten, "vi");

/** Trang không hợp để công khai trong sơ đồ (web không bán hàng trực tuyến). */
const TRANG_BO = new Set(["cart", "checkout", "my-account", "gio-hang", "thanh-toan"]);

export async function docSoDo(payload: Payload): Promise<SoDo> {
  const LOAI = ["san-pham", "bai-viet", "nhom-san-pham", "chuyen-muc", "trang"] as const;
  const [dd, cay, ...docs] = await Promise.all([
    payload.find({ collection: "duong-dan", limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { slug: true, loai: true, tro: true } }),
    docCayNhom(payload),
    payload.find({ collection: "san-pham", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { ten: true, nhomChinh: true, nhom: true } }),
    payload.find({ collection: "bai-viet", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { tieuDe: true, chuyenMuc: true, ngayDang: true }, sort: ["-ngayDang", "-id"] }),
    payload.find({ collection: "nhom-san-pham", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { ten: true } }),
    // Đọc cả chuyên mục trong thùng rác (vd. Dự án thi công gộp về /cong-trinh/) CHỈ để xếp bài; liên kết chỉ khi có đường dẫn sống.
    payload.find({ collection: "chuyen-muc", limit: 0, pagination: false, depth: 0, overrideAccess: true, trash: true, select: { ten: true, slug: true } }),
    payload.find({ collection: "trang", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { tieuDe: true } }),
  ]);
  // Đường dẫn sống theo (loại, id tài liệu).
  const duong = new Map<string, string>();
  for (const d of dd.docs as unknown as { slug: string; loai: string; tro: string }[]) {
    if ((LOAI as readonly string[]).includes(d.loai) && !duong.has(`${d.loai}:${d.tro}`)) duong.set(`${d.loai}:${d.tro}`, duongDanChuan(d.slug));
  }
  const [spR, baiR, nhomR, cmR, trangR] = docs;
  const href = (loai: string, id: number | string) => duong.get(`${loai}:${id}`) ?? null;

  // Sản phẩm (bỏ sản phẩm thử của bộ test e2e, nếu còn sót trên máy).
  const sp = (spR.docs as unknown as { id: number; ten: string; nhomChinh?: Ref; nhom?: Ref[] }[])
    .filter((x) => !/^(SP AI |Bộ xử lý thử )/.test(x.ten))
    .map((x) => ({ ...x, href: href("san-pham", x.id) }))
    .filter((x): x is typeof x & { href: string } => Boolean(x.href));
  const nhomHref = new Map((nhomR.docs as unknown as { id: number }[]).map((n) => [Number(n.id), href("nhom-san-pham", n.id)]));
  const goc = cay.con(null).filter((n) => n.loaiNhom === "loai-thiet-bi");
  /** Nhóm chính hợp lệ (thuộc cây loại thiết bị); chưa có thì lấy nhóm loại thiết bị sâu nhất trong `nhom`. */
  const nhomCua = (x: (typeof sp)[number]): NutNhom | null => {
    const chinh = idCua(x.nhomChinh);
    if (chinh && cay.theoId.get(chinh) && cay.chuoiCha(chinh)[0]?.loaiNhom === "loai-thiet-bi") return cay.theoId.get(chinh)!;
    const ung = (x.nhom ?? []).map(idCua).filter((i): i is number => i !== null && cay.chuoiCha(i)[0]?.loaiNhom === "loai-thiet-bi");
    ung.sort((a, b) => cay.chuoiCha(b).length - cay.chuoiCha(a).length);
    return ung.length ? cay.theoId.get(ung[0])! : null;
  };
  type ConTam = { ten: string; href: string; id?: number; sp: Lk[] };
  const nhomSp: (Omit<NhomSp, "con"> & { con: ConTam[] })[] = goc
    .map((g) => ({
      ten: g.ten,
      href: nhomHref.get(g.id) ?? duongDanChuan(g.slug),
      con: cay
        .con(g.id)
        .filter((c) => c.loaiNhom === "loai-thiet-bi")
        .map((c) => ({ ten: c.ten, href: nhomHref.get(c.id) ?? duongDanChuan(c.slug), id: c.id, sp: [] as Lk[] })),
      spRieng: [] as Lk[],
    }))
    .map((g) => g);
  const spKhac: Lk[] = [];
  for (const x of sp) {
    const n = nhomCua(x);
    const chuoi = n ? cay.chuoiCha(n.id) : [];
    const gi = chuoi.length ? goc.findIndex((g) => g.id === chuoi[0].id) : -1;
    const lk = { ten: x.ten, href: x.href };
    if (gi < 0) {
      spKhac.push(lk);
      continue;
    }
    const conId = chuoi[1]?.id;
    const c = conId ? nhomSp[gi].con.find((k) => k.id === conId) : undefined;
    (c ? c.sp : nhomSp[gi].spRieng).push(lk);
  }
  for (const g of nhomSp) {
    g.spRieng.sort(vi);
    for (const c of g.con) c.sp.sort(vi);
    g.con = g.con.filter((c) => c.sp.length).map(({ ten, href: h, sp: ds }) => ({ ten, href: h, sp: ds }));
  }
  spKhac.sort(vi);

  // Thương hiệu (trang nhóm loại "hãng", 11 hãng chính trước theo sườn) và dòng sản phẩm của hãng.
  const hang = cay
    .con(null)
    .filter((n) => n.loaiNhom === "hang" && nhomHref.get(n.id) && laHangMucThuongHieu(n.slug)) // chỉ 11 hãng mục Thương hiệu (sườn v5); sơ đồ ghi 17 là sai — rà 03/12
    .map((n) => ({
      ten: n.ten,
      href: nhomHref.get(n.id)!,
      slug: n.slug,
      dong: cay
        .conChau(n.id)
        .filter((i) => i !== n.id && nhomHref.get(i))
        .map((i) => ({ ten: cay.theoId.get(i)!.ten, href: nhomHref.get(i)! }))
        .sort(vi),
    }))
    .sort((a, b) => {
      const x = thuTuHang(a.slug), y = thuTuHang(b.slug);
      return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || a.ten.localeCompare(b.ten, "vi");
    })
    .map(({ slug: _s, ...h }) => h);
  // Ứng dụng (giải pháp theo không gian).
  const ungDung = [...cay.theoId.values()]
    .filter((n) => n.loaiNhom === "ung-dung" && nhomHref.get(n.id))
    .map((n) => ({ ten: n.ten, href: nhomHref.get(n.id)! }))
    .sort(vi);

  // Bài viết theo chuyên mục (bài thuộc nhiều chuyên mục: xếp vào chuyên mục đầu tiên để không lặp).
  // Chuyên mục không có trang riêng (vd. Dự án thi công đã chuyển về /cong-trinh/) vẫn dùng để xếp bài; href null.
  // Bài thuộc nhiều chuyên mục: xếp theo thứ tự ưu tiên dưới đây (một bài hiện một lần).
  const UU_TIEN = ["du-an-thi-cong", "giai-phap", "hoat-dong-doanh-nghiep", "tin-tuc-khac"];
  const cmSlug = new Map((dd.docs as unknown as { slug: string; loai: string; tro: string }[]).filter((d) => d.loai === "chuyen-muc").map((d) => [d.tro, d.slug]));
  const chuyenMuc = (cmR.docs as unknown as { id: number; ten: string; slug?: string }[])
    .map((c) => ({ id: Number(c.id), ten: c.ten, slug: c.slug ?? cmSlug.get(String(c.id)) ?? "", href: href("chuyen-muc", c.id), bai: [] as Lk[] }))
    .sort((a, b) => (UU_TIEN.indexOf(a.slug) + 99) % 99 - (UU_TIEN.indexOf(b.slug) + 99) % 99);
  const cm = chuyenMuc.filter((c) => c.href);
  const baiKhac: Lk[] = [];
  let soBai = 0;
  for (const b of baiR.docs as unknown as { id: number; tieuDe: string; chuyenMuc?: Ref[] }[]) {
    const h = href("bai-viet", b.id);
    if (!h) continue;
    soBai++;
    const lk = { ten: b.tieuDe, href: h };
    const cua = new Set((b.chuyenMuc ?? []).map(idCua));
    const c = chuyenMuc.find((x) => cua.has(x.id));
    (c ? c.bai : baiKhac).push(lk);
  }

  // Trang (giới thiệu, dịch vụ, tài nguyên, chính sách…): bỏ giỏ hàng/thanh toán.
  const trang = (trangR.docs as unknown as { id: number; tieuDe: string }[])
    .map((t) => ({ ten: t.tieuDe, href: href("trang", t.id) }))
    .filter((t): t is Lk => Boolean(t.href) && !TRANG_BO.has(t.href!.replace(/^\/|\/$/g, "")))
    .sort((a, b) => a.href.localeCompare(b.href));

  return {
    nhomSp: nhomSp as NhomSp[],
    spKhac,
    hang,
    ungDung,
    chuyenMuc: chuyenMuc.filter((c) => c.bai.length || c.href).map(({ id: _i, ...c }) => c),
    baiKhac,
    trang,
    dem: {
      sanPham: sp.length,
      nhom: [...nhomHref.values()].filter(Boolean).length,
      baiViet: soBai,
      trang: trang.length,
      chuyenMuc: cm.length,
    },
  };
}

/** Đường dẫn chính sách theo mặc định chân trang (để tách nhóm Chính sách khỏi các trang khác). */
export const DUONG_CHINH_SACH = new Set(CHAN_TRANG_MAC_DINH.map((c) => c.url));

/**
 * Bản có bộ nhớ đệm cho trang (cacheComponents): làm mới khi sitemap/danh sách đổi (tag) hoặc tối đa vài phút (cacheLife),
 * nên xuất bản/gỡ nội dung là sơ đồ theo kịp như /sitemap.xml.
 */
export async function docSoDoCache(): Promise<SoDo> {
  "use cache";
  const { cacheLife, cacheTag } = await import("next/cache");
  const { getPayload } = await import("payload");
  const config = (await import("@payload-config")).default;
  const { tag } = await import("./revalidate");
  cacheTag(tag.sitemap, tag.danhSach("san-pham"), tag.danhSach("bai-viet"), tag.danhSach("trang"), tag.danhSach("nhom-san-pham"), tag.global("dieu-huong"));
  cacheLife("minutes");
  return docSoDo(await getPayload({ config }));
}
