/**
 * Bộ lọc trang hãng (30/11, Mạnh: mẫu NovaStar). Hai tiêu chí khác cấp được tách riêng:
 * - Loại thiết bị: nhóm loại thiết bị của sản phẩm theo nhomChinh (cấp dưới nhóm gốc, vd "Bộ xử lý hình ảnh", "Card nhận").
 * - Dòng sản phẩm: series của hãng (nhóm con của trang hãng nằm gọn ≥ 80 % trong một nhóm con lớn hơn, vd H-Series trong
 *   "Bộ xử lý hình ảnh NovaStar"). Nhóm con lớn của hãng trùng nghĩa với Loại nên không lặp lại ở đây.
 * - Tìm mã: chữ và số viết liền, không dấu, không phân biệt hoa thường, so trên tên sản phẩm.
 * Số đếm kiểu faceted: lựa chọn của ô X đếm trên tập đã áp mọi điều kiện khác trừ X — lựa chọn 0 kết quả bị ẩn (trừ lựa chọn
 * đang chọn), nên không có tổ hợp vô nghĩa. Thuần, không đọc DB.
 * URL: ?loai=<slug nhóm>&dong=<slug nhóm>&q=<chữ>&trang=N. Đổi lọc/từ khóa → trang 1 (form GET không gửi `trang`).
 */
import type { CayNhom } from "./cayNhom";
import { thuocNhom, type SpLoc } from "./boLocSanPham";
import { MOI_TRANG_TRANG_HANG } from "./phanTrang";

export const MOI_TRANG_HANG = MOI_TRANG_TRANG_HANG;

export type ThamSoHang = { loai: string | null; dong: string | null; q: string; trang: number };

const mot = (v: string | string[] | undefined) => (typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined);
const SLUG = /^[a-z0-9-]{1,120}$/;

export function docThamSoHang(sp: Record<string, string | string[] | undefined>): ThamSoHang {
  const loai = mot(sp.loai)?.trim() ?? "";
  const dong = mot(sp.dong)?.trim() ?? "";
  const q = (mot(sp.q) ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  const trang = Number(mot(sp.trang) ?? "1");
  return { loai: SLUG.test(loai) ? loai : null, dong: SLUG.test(dong) ? dong : null, q, trang: Number.isInteger(trang) && trang >= 1 ? trang : 1 };
}

/** Có điều kiện lọc của trang hãng trong URL (trang đang lọc → noindex). */
export const coLocHang = (sp: Record<string, string | string[] | undefined>) => {
  const t = docThamSoHang(sp);
  return Boolean(t.loai || t.dong || t.q);
};

export function chuoiHang(t: Partial<ThamSoHang>): string {
  const p = new URLSearchParams();
  if (t.loai) p.set("loai", t.loai);
  if (t.dong) p.set("dong", t.dong);
  if (t.q) p.set("q", t.q);
  if (t.trang && t.trang > 1) p.set("trang", String(t.trang));
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** "NovaStar VX1000 Pro" → "novastarvx1000pro"; "vx 1000" khớp. */
export const chuMa = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

export type LuaChonHang = { giaTri: string; nhan: string; so: number };
export type NhomHang = { id: number; slug: string; ten: string };

export type KetQuaHang = {
  t: ThamSoHang;
  /** Sản phẩm thỏa mọi điều kiện (chưa sắp xếp, chưa phân trang). */
  kq: SpLoc[];
  tong: number;
  loai: LuaChonHang[];
  dong: LuaChonHang[];
};

const idSo = (x: SpLoc["nhomChinh"]) => (x === null || x === undefined ? null : Number(typeof x === "object" ? x.id : x));

/** Loại thiết bị của sản phẩm: nhóm ngay dưới nhóm gốc loại thiết bị trên chuỗi cha của nhomChinh (nhóm gốc nếu chỉ một cấp). */
export function loaiCua(sp: SpLoc, cay: CayNhom): NhomHang | null {
  const c = idSo(sp.nhomChinh);
  if (c === null) return null;
  const chuoi = cay.chuoiCha(c);
  if (chuoi[0]?.loaiNhom !== "loai-thiet-bi") return null;
  const n = chuoi[1] ?? chuoi[0];
  return n ? { id: n.id, slug: n.slug, ten: n.ten } : null;
}

/** Series của hãng: nhóm con của trang hãng có ≥ 80 % sản phẩm nằm trong một nhóm con khác lớn hơn. */
export function seriesCuaHang(ds: SpLoc[], cay: CayNhom, hangId: number): NhomHang[] {
  const con = cay.con(hangId).filter((c) => c.loaiNhom !== "khac");
  const tap = new Map(con.map((c) => [c.id, new Set(ds.filter((sp) => thuocNhom(sp, cay, c.id)).map((sp) => sp.id))]));
  return con
    .filter((a) => {
      const A = tap.get(a.id)!;
      if (!A.size) return false;
      return con.some((b) => {
        const B = tap.get(b.id)!;
        return b.id !== a.id && B.size > A.size && [...A].filter((i) => B.has(i)).length / A.size >= 0.8;
      });
    })
    .map((c) => ({ id: c.id, slug: c.slug, ten: c.ten }));
}

/** Tính bộ lọc: `ds` là sản phẩm của hãng. Giá trị lạ (slug không thuộc hãng) bị bỏ im lặng. */
export function tinhLocHang(ds: SpLoc[], t0: ThamSoHang, cay: CayNhom, hangId: number): KetQuaHang {
  const loaiTheoSp = new Map(ds.map((sp) => [sp.id, loaiCua(sp, cay)]));
  const cacLoai = new Map<string, NhomHang>();
  for (const l of loaiTheoSp.values()) if (l) cacLoai.set(l.slug, l);
  const series = seriesCuaHang(ds, cay, hangId);
  const t: ThamSoHang = { ...t0, loai: t0.loai && cacLoai.has(t0.loai) ? t0.loai : null, dong: t0.dong && series.some((s) => s.slug === t0.dong) ? t0.dong : null };
  const q = chuMa(t.q);
  const dongCua = (slug: string) => series.find((s) => s.slug === slug);
  const ap = (bo?: "loai" | "dong") =>
    ds.filter((sp) => {
      if (bo !== "loai" && t.loai && loaiTheoSp.get(sp.id)?.slug !== t.loai) return false;
      if (bo !== "dong" && t.dong) {
        const d = dongCua(t.dong);
        if (!d || !thuocNhom(sp, cay, d.id)) return false;
      }
      return !q || chuMa(sp.ten).includes(q);
    });
  const kq = ap();
  const choLoai = ap("loai");
  const choDong = ap("dong");
  const loai = [...cacLoai.values()]
    .map((l) => ({ giaTri: l.slug, nhan: l.ten, so: choLoai.filter((sp) => loaiTheoSp.get(sp.id)?.slug === l.slug).length }))
    .filter((x) => x.so > 0 || x.giaTri === t.loai)
    .sort((a, b) => b.so - a.so || a.nhan.localeCompare(b.nhan, "vi"));
  const dong = series
    .map((s) => ({ giaTri: s.slug, nhan: s.ten, so: choDong.filter((sp) => thuocNhom(sp, cay, s.id)).length }))
    .filter((x) => x.so > 0 || x.giaTri === t.dong);
  return { t, kq, tong: ds.length, loai, dong };
}
