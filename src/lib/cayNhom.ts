/**
 * Cây nhóm sản phẩm theo sườn (FR-018): đọc một lần mọi nhóm đã xuất bản (quyền khách), dựng chuỗi cha và tập nhóm con.
 * Dùng cho breadcrumb sản phẩm/nhóm, trang nhóm (liệt kê sản phẩm của cả nhóm con), /san-pham/, menu tự động.
 */
import type { Payload } from "payload";

import { duongDanChuan } from "./chuanHoaUrl";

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
  const con = (id: number | null) => ds.filter((n) => n.cha === id).sort(sapXep);
  const chuoiCha = (id: number) => {
    const out: NutNhom[] = [];
    for (let n = theoId.get(id), i = 0; n && i < 10; n = n.cha ? theoId.get(n.cha) : undefined, i++) out.unshift(n);
    return out;
  };
  const conChau = (id: number) => {
    const out = [id];
    for (let i = 0; i < out.length; i++) for (const c of ds) if (c.cha === out[i] && !out.includes(c.id)) out.push(c.id);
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

/** Số sản phẩm đã xuất bản thuộc nhóm hoặc nhóm con (quyền khách). */
export async function demSanPham(payload: Payload, cay: CayNhom, id: number): Promise<number> {
  return (await payload.count({ collection: "san-pham", where: { nhom: { in: cay.conChau(id) } }, overrideAccess: false })).totalDocs;
}
