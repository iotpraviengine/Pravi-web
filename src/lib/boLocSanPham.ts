/**
 * Bộ lọc sản phẩm (T079 — FR-013, quickstart 8): lọc theo nhóm loại thiết bị, hãng, trong nhà / ngoài trời, khoảng bước điểm
 * ảnh. Tham số nằm trên URL (form GET, chạy khi tắt JavaScript, chia sẻ được). Giá trị lọc môi trường và bước điểm ảnh là
 * `SanPham.boLoc`, chỉ suy từ thông số ĐÃ ĐỐI CHIẾU tài liệu hãng (hiến pháp II) — sản phẩm chưa có thì không lọt vào lọc đó.
 *
 * Cách tính: đọc MỘT lần mọi sản phẩm đã xuất bản (quyền khách, chỉ các trường lọc), lọc và đếm trong bộ nhớ, nên số đếm của
 * từng lựa chọn luôn khớp với kết quả khi chọn nó (đếm theo các bộ lọc KHÁC đang bật — kiểu "faceted").
 */
import type { CayNhom } from "./cayNhom";

export type MoiTruong = "trong-nha" | "ngoai-troi";
export const MOI_TRUONG: { giaTri: MoiTruong; nhan: string }[] = [
  { giaTri: "trong-nha", nhan: "Trong nhà" },
  { giaTri: "ngoai-troi", nhan: "Ngoài trời" },
];

/** Khoảng bước điểm ảnh (mm). Hai đầu theo cách khách hay nói "P3 đến P6": 3–6 gồm cả 3 và 6. */
export const KHOANG_BUOC: { giaTri: string; nhan: string; tu: number; den: number; gomTu: boolean; gomDen: boolean }[] = [
  { giaTri: "duoi-2", nhan: "Dưới 2 mm", tu: 0, den: 2, gomTu: true, gomDen: false },
  { giaTri: "2-3", nhan: "2 đến dưới 3 mm", tu: 2, den: 3, gomTu: true, gomDen: false },
  { giaTri: "3-6", nhan: "3 đến 6 mm", tu: 3, den: 6, gomTu: true, gomDen: true },
  { giaTri: "6-10", nhan: "Trên 6 đến dưới 10 mm", tu: 6, den: 10, gomTu: false, gomDen: false },
  { giaTri: "tu-10", nhan: "Từ 10 mm", tu: 10, den: Number.POSITIVE_INFINITY, gomTu: true, gomDen: false },
];

export type ThamSoLoc = { nhom: string | null; hang: string | null; moiTruong: MoiTruong | null; buoc: string | null; trang: number };

const mot = (v: string | string[] | undefined) => (typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined);
const SLUG = /^[a-z0-9-]{1,120}$/;

/** Đọc tham số URL. Giá trị lạ bị bỏ qua (coi như không lọc), không báo lỗi. */
export function docThamSo(sp: Record<string, string | string[] | undefined>): ThamSoLoc {
  const nhom = mot(sp.nhom)?.trim() ?? "";
  const hang = mot(sp.hang)?.trim() ?? "";
  const mt = mot(sp.moiTruong)?.trim() ?? "";
  const buoc = mot(sp.buoc)?.trim() ?? "";
  const trang = Number(mot(sp.trang) ?? "1");
  return {
    nhom: SLUG.test(nhom) ? nhom : null,
    hang: SLUG.test(hang) ? hang : null,
    moiTruong: MOI_TRUONG.some((m) => m.giaTri === mt) ? (mt as MoiTruong) : null,
    buoc: KHOANG_BUOC.some((k) => k.giaTri === buoc) ? buoc : null,
    trang: Number.isInteger(trang) && trang >= 1 ? trang : 1,
  };
}

export const coLoc = (t: ThamSoLoc) => Boolean(t.nhom || t.hang || t.moiTruong || t.buoc);

/** Chuỗi truy vấn chuẩn (thứ tự cố định, bỏ ô trống) — dùng cho liên kết phân trang và "bỏ một bộ lọc". */
export function chuoiLoc(t: Partial<ThamSoLoc>): string {
  const p = new URLSearchParams();
  if (t.nhom) p.set("nhom", t.nhom);
  if (t.hang) p.set("hang", t.hang);
  if (t.moiTruong) p.set("moiTruong", t.moiTruong);
  if (t.buoc) p.set("buoc", t.buoc);
  if (t.trang && t.trang > 1) p.set("trang", String(t.trang));
  const s = p.toString();
  return s ? `?${s}` : "";
}

type Ref = number | string | { id: number | string } | null | undefined;
const id = (x: Ref): number | null => (x === null || x === undefined ? null : Number(typeof x === "object" ? x.id : x));

export type SpLoc = {
  id: number;
  ten: string;
  nhomChinh?: Ref;
  nhom?: Ref[] | null;
  thuongHieu?: Ref;
  boLoc?: { trongNhaNgoaiTroi?: "trong-nha" | "ngoai-troi" | "ca-hai" | null; buocDiemAnh?: number | null } | null;
};

/** Sản phẩm thuộc nhóm loại thiết bị `ids` (cây con) theo đúng quy tắc của trang nhóm: nhomChinh, chưa có thì theo nhom. */
export function thuocNhom(sp: SpLoc, ids: Set<number>): boolean {
  const chinh = id(sp.nhomChinh);
  if (chinh !== null) return ids.has(chinh);
  return (sp.nhom ?? []).some((x) => {
    const n = id(x);
    return n !== null && ids.has(n);
  });
}

export const hopMoiTruong = (sp: SpLoc, mt: MoiTruong) => sp.boLoc?.trongNhaNgoaiTroi === mt || sp.boLoc?.trongNhaNgoaiTroi === "ca-hai";

export function trongKhoang(b: number | null | undefined, giaTri: string): boolean {
  const k = KHOANG_BUOC.find((x) => x.giaTri === giaTri);
  if (!k || b === null || b === undefined || !Number.isFinite(b)) return false;
  const tren = k.gomTu ? b >= k.tu : b > k.tu;
  const duoi = k.gomDen ? b <= k.den : b < k.den;
  return tren && duoi;
}

export type NguCanh = { cay: CayNhom; hangTheoSlug: Map<string, { id: number; ten: string }> };

/** Áp các bộ lọc, trừ bộ lọc `bo` (để đếm lựa chọn của chính bộ lọc đó). */
export function apLoc(ds: SpLoc[], t: ThamSoLoc, nc: NguCanh, bo?: keyof ThamSoLoc): SpLoc[] {
  // Như dieuKienSanPham: xét loại của NHÓM GỐC (nhóm con loại "dòng", "hãng" dưới gốc loại thiết bị vẫn lọc theo nhomChinh).
  const nhomId = t.nhom ? [...nc.cay.theoId.values()].find((n) => n.slug === t.nhom && nc.cay.chuoiCha(n.id)[0]?.loaiNhom === "loai-thiet-bi")?.id : undefined;
  const ids = nhomId !== undefined ? new Set(nc.cay.conChau(nhomId)) : null;
  const hangId = t.hang ? (nc.hangTheoSlug.get(t.hang)?.id ?? -1) : null;
  return ds.filter(
    (sp) =>
      (bo === "nhom" || !t.nhom || (ids !== null && thuocNhom(sp, ids))) &&
      (bo === "hang" || hangId === null || id(sp.thuongHieu) === hangId) &&
      (bo === "moiTruong" || !t.moiTruong || hopMoiTruong(sp, t.moiTruong)) &&
      (bo === "buoc" || !t.buoc || trongKhoang(sp.boLoc?.buocDiemAnh, t.buoc)),
  );
}

export type LuaChon = { giaTri: string; nhan: string; so: number };

/** Số lượng từng lựa chọn của mỗi bộ lọc, tính theo các bộ lọc khác đang bật. */
export function demLuaChon(ds: SpLoc[], t: ThamSoLoc, nc: NguCanh): { nhom: LuaChon[]; hang: LuaChon[]; moiTruong: LuaChon[]; buoc: LuaChon[] } {
  const choNhom = apLoc(ds, t, nc, "nhom");
  const choHang = apLoc(ds, t, nc, "hang");
  const choMt = apLoc(ds, t, nc, "moiTruong");
  const choBuoc = apLoc(ds, t, nc, "buoc");
  // Nhóm: nhóm lớn loại thiết bị và các nhóm con trực tiếp, theo thứ tự sườn; tên con có tiền tố nhóm lớn để đọc được trong ô chọn.
  const nhom: LuaChon[] = [];
  for (const lon of nc.cay.con(null).filter((n) => n.loaiNhom === "loai-thiet-bi")) {
    const dem = (nid: number) => {
      const ids = new Set(nc.cay.conChau(nid));
      return choNhom.filter((sp) => thuocNhom(sp, ids)).length;
    };
    nhom.push({ giaTri: lon.slug, nhan: lon.ten, so: dem(lon.id) });
    for (const c of nc.cay.con(lon.id).filter((x) => x.loaiNhom !== "khac")) nhom.push({ giaTri: c.slug, nhan: `${lon.ten} › ${c.ten}`, so: dem(c.id) });
  }
  const hang = [...nc.hangTheoSlug.entries()]
    // Giữ thứ tự của hangTheoSlug (trang đọc hãng theo thuTu: NovaStar, PixelHue, BOE… trước — sếp 21/11).
    .map(([slug, h]) => ({ giaTri: slug, nhan: h.ten, so: choHang.filter((sp) => id(sp.thuongHieu) === h.id).length }));
  const moiTruong = MOI_TRUONG.map((m) => ({ giaTri: m.giaTri, nhan: m.nhan, so: choMt.filter((sp) => hopMoiTruong(sp, m.giaTri)).length }));
  const buoc = KHOANG_BUOC.map((k) => ({ giaTri: k.giaTri, nhan: k.nhan, so: choBuoc.filter((sp) => trongKhoang(sp.boLoc?.buocDiemAnh, k.giaTri)).length }));
  return { nhom, hang, moiTruong, buoc };
}
