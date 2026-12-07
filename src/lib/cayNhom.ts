/**
 * Cây nhóm sản phẩm theo sườn (FR-018): đọc một lần mọi nhóm đã xuất bản (quyền khách), dựng chuỗi cha và tập nhóm con.
 * Dùng cho breadcrumb sản phẩm/nhóm, trang nhóm (liệt kê sản phẩm của cả nhóm con), /san-pham/, menu tự động.
 */
import type { Payload } from "payload";

import { duongDanChuan } from "./chuanHoaUrl";
import { NHOM_CON_AN } from "./nhomAn";

export type LoaiNhom = "loai-thiet-bi" | "ung-dung" | "hang" | "dong" | "khac";
export type NutNhom = { id: number; ten: string; slug: string; cha: number | null; loaiNhom: LoaiNhom; thuTu: number };

export type CayNhom = {
  theoId: Map<number, NutNhom>;
  con: (id: number | null) => NutNhom[];
  chuoiCha: (id: number) => NutNhom[];
  conChau: (id: number) => number[];
};

export async function docCayNhom(payload: Payload): Promise<CayNhom> {
  const r = await payload.find({
    collection: "nhom-san-pham",
    limit: 0,
    pagination: false,
    depth: 0,
    overrideAccess: false,
    select: { ten: true, slug: true, cha: true, loaiNhom: true, thuTu: true },
  });
  const ds = (r.docs as unknown as (Omit<NutNhom, "cha" | "thuTu"> & { cha?: number | { id: number } | null; thuTu?: number | null })[]).map((n) => ({
    ...n,
    cha: n.cha && typeof n.cha === "object" ? n.cha.id : (n.cha ?? null),
    thuTu: n.thuTu ?? 100,
    loaiNhom: n.loaiNhom ?? "loai-thiet-bi",
  }));
  const theoId = new Map(ds.map((n) => [n.id, n]));
  const sapXep = (a: NutNhom, b: NutNhom) => a.thuTu - b.thuTu || a.ten.localeCompare(b.ten, "vi");
  // Nhóm con ẩn (NHOM_CON_AN) không là "con" của nhóm cha: không lên menu, ô Loại, số đếm; trang riêng của nó vẫn dùng conChau(chính nó).
  const an = (n: NutNhom) => n.cha !== null && NHOM_CON_AN.has(n.slug);
  const con = (id: number | null) => ds.filter((n) => n.cha === id && !an(n)).sort(sapXep);
  const chuoiCha = (id: number) => {
    const out: NutNhom[] = [];
    for (let n = theoId.get(id), i = 0; n && i < 10; n = n.cha ? theoId.get(n.cha) : undefined, i++) out.unshift(n);
    return out;
  };
  const conChau = (id: number) => {
    const out = [id];
    for (let i = 0; i < out.length; i++) for (const c of ds) if (c.cha === out[i] && !an(c) && !out.includes(c.id)) out.push(c.id);
    return out;
  };
  return { theoId, con, chuoiCha, conChau };
}

/** Mục gốc của breadcrumb theo loại nhóm: Sản phẩm / Giải pháp / Thương hiệu. */
export function mucGoc(loai: LoaiNhom): { ten: string; href: string } | null {
  if (loai === "loai-thiet-bi") return { ten: "Sản phẩm", href: "/san-pham/" };
  if (loai === "ung-dung") return { ten: "Giải pháp", href: "/giai-phap/" };
  if (loai === "hang" || loai === "dong") return { ten: "Thương hiệu", href: "/thuong-hieu/" };
  return null;
}

/** Chuỗi breadcrumb (không gồm Trang chủ, không gồm trang hiện tại) cho một nhóm. */
export function viTriNhom(cay: CayNhom, id: number): { ten: string; href: string }[] {
  const chuoi = cay.chuoiCha(id);
  const goc = chuoi[0] ? mucGoc(chuoi[0].loaiNhom) : null;
  return [...(goc ? [goc] : []), ...chuoi.slice(0, -1).map((n) => ({ ten: n.ten, href: duongDanChuan(n.slug) }))];
}

/**
 * Điều kiện "sản phẩm thuộc nhóm" (Fable S-04 — sườn: mỗi model đúng một nhóm chính):
 * - nhóm LOẠI THIẾT BỊ (và nhóm con): theo `nhomChinh` ∈ cây con; sản phẩm chưa có nhóm chính thì theo `nhom` như cũ;
 * - nhóm ứng dụng, hãng, dòng, khác: theo `nhom` (thuộc tính — một model hiện ở nhiều nơi).
 * Proxy (src/app/api/noi-bo/trang/route.ts) đếm số trang theo ĐÚNG quy tắc này.
 */
export function dieuKienSanPham(cay: CayNhom, id: number): Record<string, unknown> {
  const ids = cay.conChau(id);
  const goc = cay.chuoiCha(id)[0];
  if (goc?.loaiNhom !== "loai-thiet-bi") return { nhom: { in: ids } };
  return { or: [{ nhomChinh: { in: ids } }, { and: [{ nhomChinh: { exists: false } }, { nhom: { in: ids } }] }] };
}

/** Số sản phẩm đã xuất bản thuộc nhóm (quyền khách), theo `dieuKienSanPham`. */
export async function demSanPham(payload: Payload, cay: CayNhom, id: number): Promise<number> {
  return (await payload.count({ collection: "san-pham", where: dieuKienSanPham(cay, id) as never, overrideAccess: false })).totalDocs;
}

/** Các nhóm (kèm nhóm cha) có ít nhất một sản phẩm theo `dieuKienSanPham` — nhóm rỗng không lên menu. */
export function nhomCoSanPham(cay: CayNhom, sp: { nhom?: (number | { id: number })[] | null; nhomChinh?: number | { id: number } | null }[]): Set<number> {
  const id = (x: number | { id: number }) => (typeof x === "object" ? x.id : x);
  const co = new Set<number>();
  const them = (x: number) => cay.chuoiCha(x).forEach((n) => co.add(n.id));
  for (const s of sp) {
    const chinh = s.nhomChinh ? id(s.nhomChinh) : null;
    if (chinh && cay.theoId.has(chinh)) them(chinh);
    for (const x of s.nhom ?? []) {
      const goc = cay.chuoiCha(id(x))[0];
      if (!chinh || goc?.loaiNhom !== "loai-thiet-bi") them(id(x));
    }
  }
  return co;
}
