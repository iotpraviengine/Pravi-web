/**
 * Bộ lọc sản phẩm dùng chung cho /san-pham/ và trang nhóm (T079 — FR-013; làm lại 23/11: các ô liên kết với nhau).
 *
 * - Phạm vi: /san-pham/ = mọi sản phẩm; trang nhóm = sản phẩm của nhóm đó (đúng quy tắc `dieuKienSanPham`).
 * - Tham số `nhom` hiện thành hai ô: Nhóm thiết bị (nhóm lớn, chỉ ở /san-pham/) và Loại (nhóm con của nhóm lớn đang chọn,
 *   hoặc của nhóm đang xem).
 * - Số đếm kiểu faceted: lựa chọn của ô X đếm trên tập đã áp MỌI điều kiện khác trừ X, nên số đếm luôn bằng số kết quả khi
 *   chọn nó. Chỉ hiện lựa chọn có sản phẩm; ô chỉ hiện khi nó thật sự chia được tập hiện tại.
 * - Các ô khác nhau kết hợp AND; mỗi ô một lựa chọn.
 * - Điều kiện không còn khớp (đổi nhóm làm hãng/bước cũ không còn sản phẩm, đường dẫn cũ) bị bỏ tự động theo thứ tự ưu tiên
 *   nhóm → hãng → môi trường → bước, kèm danh sách đã bỏ để báo cho khách.
 * - Lọc trên TOÀN BỘ sản phẩm của phạm vi (đọc một lần, lọc trong bộ nhớ), không chỉ trang hiện tại.
 * Môi trường và bước điểm ảnh chỉ từ thông số đã đối chiếu tài liệu hãng (src/lib/chuanHoaBoLoc.ts — hiến pháp II).
 * Tệp này thuần (không đọc DB) để dùng được cả ở máy chủ lẫn trình duyệt.
 */
import type { CayNhom, NutNhom } from "./cayNhom";
import { coDieuKienTT, docDieuKienTT, ghiDieuKienTT, hoSoCua, hopDieuKienTT, nhanChipTT, timKhoaUrl, type DieuKienTT, type KhoaThuocTinh } from "./hoSoLoc";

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

/** Cách xếp ở trang nhóm (03/12): mặc định "hãng chính trước" thì không ghi vào URL. Không phải điều kiện lọc (coLoc bỏ qua). */
export type SapXepLoc = "ten" | "buoc";
export const SAP_XEP_LOC: { giaTri: SapXepLoc | ""; nhan: string }[] = [
  { giaTri: "", nhan: "Hãng chính trước" },
  { giaTri: "ten", nhan: "Tên A → Z" },
  { giaTri: "buoc", nhan: "Bước điểm ảnh nhỏ → lớn" },
];

export type ThamSoLoc = { nhom: string | null; hang: string | null; moiTruong: MoiTruong | null; buoc: string | null; trang: number; sx?: SapXepLoc; tt?: DieuKienTT };
export const THAM_SO_LOC = ["nhom", "hang", "moiTruong", "buoc"] as const;
export type KhoaLoc = (typeof THAM_SO_LOC)[number];

const mot = (v: string | string[] | undefined) => (typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined);
const SLUG = /^[a-z0-9-]{1,120}$/;

/** Đọc tham số URL. Giá trị sai dạng bị bỏ qua (coi như không lọc), không báo lỗi. */
export function docThamSo(sp: Record<string, string | string[] | undefined>): ThamSoLoc {
  // Form GET không JavaScript gửi hai ô `nhom` (Nhóm thiết bị, Loại): lấy giá trị KHÔNG rỗng cuối cùng (Loại thắng).
  const nhom = (Array.isArray(sp.nhom) ? sp.nhom.filter((x) => x.trim()).at(-1) : sp.nhom)?.trim() ?? "";
  const hang = mot(sp.hang)?.trim() ?? "";
  const mt = mot(sp.moiTruong)?.trim() ?? "";
  const buoc = mot(sp.buoc)?.trim() ?? "";
  const trang = Number(mot(sp.trang) ?? "1");
  const sx = mot(sp.sx)?.trim() ?? "";
  return {
    nhom: SLUG.test(nhom) ? nhom : null,
    hang: SLUG.test(hang) ? hang : null,
    moiTruong: MOI_TRUONG.some((m) => m.giaTri === mt) ? (mt as MoiTruong) : null,
    buoc: KHOANG_BUOC.some((k) => k.giaTri === buoc) ? buoc : null,
    trang: Number.isInteger(trang) && trang >= 1 ? trang : 1,
    ...(sx === "ten" || sx === "buoc" ? { sx: sx as SapXepLoc } : {}),
    ...(coDieuKienTT(docDieuKienTT(sp)) ? { tt: docDieuKienTT(sp) } : {}),
  };
}

export const coLoc = (t: Partial<ThamSoLoc>) => Boolean(t.nhom || t.hang || t.moiTruong || t.buoc || coDieuKienTT(t.tt));

/** Chuỗi truy vấn chuẩn (thứ tự cố định, bỏ ô trống, bỏ trang 1) — một URL cho một trạng thái lọc. */
export function chuoiLoc(t: Partial<ThamSoLoc>): string {
  const p = new URLSearchParams();
  if (t.nhom) p.set("nhom", t.nhom);
  if (t.hang) p.set("hang", t.hang);
  if (t.moiTruong) p.set("moiTruong", t.moiTruong);
  if (t.buoc) p.set("buoc", t.buoc);
  ghiDieuKienTT(p, t.tt);
  if (t.sx) p.set("sx", t.sx);
  if (t.trang && t.trang > 1) p.set("trang", String(t.trang));
  const s = p.toString();
  return s ? `?${s}` : "";
}

type Ref = number | string | { id: number | string } | null | undefined;
const id = (x: Ref): number | null => (x === null || x === undefined ? null : Number(typeof x === "object" ? x.id : x));

/** Một sản phẩm ở dạng gọn cho bộ lọc. `buoc`, `moiTruong`: từ thông số đã đối chiếu (suyThuocTinh). */
export type SpLoc = {
  id: number;
  ten: string;
  nhomChinh?: Ref;
  nhom?: Ref[] | null;
  thuongHieu?: Ref;
  buoc?: number[] | null;
  moiTruong?: "trong-nha" | "ngoai-troi" | "ca-hai" | null;
  /** Thuộc tính theo loại (tải điểm ảnh, cổng Ethernet ra, công suất điện) — src/lib/hoSoLoc.ts. */
  tt?: Partial<Record<KhoaThuocTinh, number[]>> | null;
};

/** Hãng trong ô Hãng. `ids`: các bản ghi thương hiệu gộp chung (cùng tên khi so không phân biệt hoa thường, dấu cách). */
export type HangLoc = { ids: number[]; ten: string };

/** Ngữ cảnh: cây nhóm, hãng theo slug (đúng thứ tự hiện), phạm vi (id nhóm đang xem; null = /san-pham/). */
export type NguCanh = { cay: CayNhom; hangTheoSlug: Map<string, HangLoc>; phamVi: number | null };

/** Sản phẩm thuộc nhóm `nid` theo đúng quy tắc trang nhóm (dieuKienSanPham): loại thiết bị theo nhomChinh, còn lại theo nhom. */
export function thuocNhom(sp: SpLoc, cay: CayNhom, nid: number): boolean {
  const ids = new Set(cay.conChau(nid));
  const trongNhom = (sp.nhom ?? []).some((x) => {
    const n = id(x);
    return n !== null && ids.has(n);
  });
  if (cay.chuoiCha(nid)[0]?.loaiNhom !== "loai-thiet-bi") return trongNhom;
  const chinh = id(sp.nhomChinh);
  return chinh !== null ? ids.has(chinh) : trongNhom;
}

export const hopMoiTruong = (sp: SpLoc, mt: MoiTruong) => sp.moiTruong === mt || sp.moiTruong === "ca-hai";

export function trongKhoang(b: number | null | undefined, giaTri: string): boolean {
  const k = KHOANG_BUOC.find((x) => x.giaTri === giaTri);
  if (!k || b === null || b === undefined || !Number.isFinite(b)) return false;
  const tren = k.gomTu ? b >= k.tu : b > k.tu;
  const duoi = k.gomDen ? b <= k.den : b < k.den;
  return tren && duoi;
}

/** Model nhiều bước điểm ảnh (cabin nhiều phiên bản) khớp khoảng nếu MỘT bước của nó nằm trong khoảng. */
export const coBuocTrong = (sp: SpLoc, giaTri: string) => (sp.buoc ?? []).some((b) => trongKhoang(b, giaTri));

const khongKhac = (n: NutNhom | undefined): n is NutNhom => Boolean(n && n.loaiNhom !== "khac");

/**
 * Nhóm hợp lệ cho giá trị `nhom` trong phạm vi. /san-pham/: nhóm gốc loại thiết bị hoặc con trực tiếp của nó;
 * trang nhóm: con trực tiếp của nhóm đang xem. Ngoài phạm vi → undefined (coi như không lọc).
 */
export function timNhom(nc: NguCanh, slug: string | null): NutNhom | undefined {
  if (!slug) return undefined;
  const n = [...nc.cay.theoId.values()].find((x) => x.slug === slug);
  if (!khongKhac(n)) return undefined;
  if (nc.phamVi !== null) return n.cha === nc.phamVi ? n : undefined;
  if (n.cha === null) return n.loaiNhom === "loai-thiet-bi" ? n : undefined;
  const cha = nc.cay.theoId.get(n.cha);
  return cha && cha.cha === null && cha.loaiNhom === "loai-thiet-bi" ? n : undefined;
}

/** Sản phẩm trong phạm vi (trang nhóm: của nhóm; /san-pham/: tất cả). */
export const trongPhamVi = (ds: SpLoc[], nc: NguCanh) => (nc.phamVi === null ? ds : ds.filter((sp) => thuocNhom(sp, nc.cay, nc.phamVi!)));

/** Áp các điều kiện (trừ ô `bo`) lên tập đã trong phạm vi. Giá trị không có trong ngữ cảnh → không khớp sản phẩm nào. */
export function apLoc(ds: SpLoc[], t: Partial<ThamSoLoc>, nc: NguCanh, bo?: KhoaLoc | `f.${string}`): SpLoc[] {
  const nhom = bo !== "nhom" && t.nhom ? (timNhom(nc, t.nhom)?.id ?? -1) : null;
  const hang = bo !== "hang" && t.hang ? new Set(nc.hangTheoSlug.get(t.hang)?.ids ?? []) : null;
  return ds.filter(
    (sp) =>
      (nhom === null || (nhom >= 0 && thuocNhom(sp, nc.cay, nhom))) &&
      (hang === null || hang.has(id(sp.thuongHieu) ?? -1)) &&
      (bo === "moiTruong" || !t.moiTruong || hopMoiTruong(sp, t.moiTruong)) &&
      (bo === "buoc" || !t.buoc || coBuocTrong(sp, t.buoc)) &&
      hopDieuKienTT(sp, t.tt, nc.cay, bo),
  );
}

/** `boBot`: chọn nó sẽ bỏ bớt điều kiện khác (ô Nhóm, Loại — đổi nhóm luôn được, `so` là số kết quả SAU khi bỏ). */
export type LuaChon = { giaTri: string; nhan: string; so: number; boBot?: true };

/** Một ô lọc như giao diện cần. `ten`: tham số URL; `rong`: giá trị khi chọn "Tất cả" (ô Loại ở /san-pham/ → nhóm lớn). */
export type TruongLoc = {
  khoa: "nhom" | "loai" | "hang" | "moiTruong" | "buoc";
  ten: KhoaLoc;
  nhan: string;
  tatCa: string;
  giaTri: string | null;
  rong: string | null;
  ds: LuaChon[];
  /** Ô thuộc tính thông số: "41/96 sản phẩm có dữ liệu" trên tập đếm của ô. */
  phu?: string;
};

export type ChipLoc = { khoa: string; nhan: string; t: ThamSoLoc };

export type KetQuaLoc = {
  /** Tham số đã làm sạch (bỏ giá trị lạ và điều kiện không còn khớp). */
  t: ThamSoLoc;
  /** Nhãn các điều kiện bị bỏ tự động vì không còn sản phẩm. */
  boDi: string[];
  /** Sản phẩm thỏa mọi điều kiện (chưa sắp xếp, chưa phân trang). */
  kq: SpLoc[];
  /** Tổng sản phẩm trong phạm vi. */
  tong: number;
  /** Các ô nên hiện, theo thứ tự. */
  truong: TruongLoc[];
  /** Điều kiện đang bật, mỗi cái kèm trạng thái khi bỏ riêng nó. */
  chip: ChipLoc[];
};

const nhanKhoang = (g: string) => KHOANG_BUOC.find((k) => k.giaTri === g)?.nhan ?? g;
const nhanMt = (g: string) => MOI_TRUONG.find((k) => k.giaTri === g)?.nhan ?? g;

/** Làm sạch tham số: giá trị lạ → bỏ im lặng; hợp lệ mà không còn sản phẩm khi ghép các điều kiện ưu tiên hơn → bỏ, báo. */
export function lamSach(ds: SpLoc[], t0: ThamSoLoc, nc: NguCanh): { t: ThamSoLoc; boDi: string[] } {
  const t: ThamSoLoc = { nhom: null, hang: null, moiTruong: null, buoc: null, trang: t0.trang, ...(t0.sx ? { sx: t0.sx } : {}) };
  const boDi: string[] = [];
  const nhanCua: Record<KhoaLoc, (g: string) => string | null> = {
    nhom: (g) => timNhom(nc, g)?.ten ?? null,
    hang: (g) => nc.hangTheoSlug.get(g)?.ten ?? null,
    moiTruong: (g) => nhanMt(g),
    buoc: (g) => `bước ${nhanKhoang(g).toLocaleLowerCase("vi")}`,
  };
  for (const k of THAM_SO_LOC) {
    const g = t0[k];
    if (!g) continue;
    const nhan = nhanCua[k](g);
    if (nhan === null) continue;
    if (apLoc(ds, { ...t, [k]: g }, nc).length) Object.assign(t, { [k]: g });
    else boDi.push(nhan);
  }
  // Thông số theo loại (05/12): giữ ô còn ra kết quả khi ghép với các điều kiện trên; không còn → bỏ, báo.
  for (const [url, ma] of Object.entries(t0.tt ?? {})) {
    // Khóa của loại không có trong phạm vi (đổi nhóm) → bỏ im lặng.
    if (!ma.length || !ds.some((sp) => hoSoCua(sp, nc.cay)?.id === timKhoaUrl(url)?.hs.id)) continue;
    const thu = { ...t, tt: { ...(t.tt ?? {}), [url]: ma } };
    if (apLoc(ds, thu, nc).length) Object.assign(t, { tt: thu.tt });
    else boDi.push(ma.map((m) => nhanChipTT(url, m) ?? m).join(", "));
  }
  if (boDi.length) t.trang = 1;
  return { t, boDi };
}

type TruongTam = TruongLoc & { tap: number };

/** Ô hữu ích: đang chọn; hoặc chia tập đếm thành ≥ 2 phần; nhóm/hãng: một lựa chọn vẫn hữu ích nếu nó loại bớt sản phẩm. */
function huuIch(f: TruongTam): boolean {
  if (f.khoa === "nhom" || f.giaTri) return true;
  const co = f.ds.filter((x) => x.so > 0);
  // Thông số: một lựa chọn duy nhất chỉ tách "có dữ liệu" khỏi "chưa có" — dễ hiểu sai thành "chỉ có chừng ấy model".
  if (f.khoa === "moiTruong" || f.khoa === "buoc") return co.length >= 2;
  return co.length >= 2 || (co.length === 1 && co[0].so < f.tap);
}

/** Tính toàn bộ bộ lọc cho một lần dựng trang: làm sạch tham số, kết quả, các ô kèm số đếm, chip. */
export function tinhBoLoc(tatCa: SpLoc[], t0: ThamSoLoc, nc: NguCanh): KetQuaLoc {
  const ds = trongPhamVi(tatCa, nc);
  const { t, boDi } = lamSach(ds, t0, nc);
  const kq = apLoc(ds, t, nc);
  const nhomChon = timNhom(nc, t.nhom);
  const truong: TruongTam[] = [];

  const choNhom = apLoc(ds, t, nc, "nhom");
  // Ô Nhóm, Loại: nhóm không còn sản phẩm với các điều kiện khác vẫn chọn được (đổi nhóm là việc chính) — số hiện là số kết
  // quả sau khi làm sạch, kèm cờ "bỏ bớt điều kiện". Nhóm rỗng hẳn vẫn bị ẩn.
  const luaChonNhom = (n: NutNhom): LuaChon => {
    const so = choNhom.filter((sp) => thuocNhom(sp, nc.cay, n.id)).length;
    if (so || !coLoc({ ...t, nhom: null })) return { giaTri: n.slug, nhan: n.ten, so };
    const sau = apLoc(ds, lamSach(ds, { ...t, nhom: n.slug }, nc).t, nc).length;
    return sau ? { giaTri: n.slug, nhan: n.ten, so: sau, boBot: true } : { giaTri: n.slug, nhan: n.ten, so: 0 };
  };
  const dem = (n: NutNhom) => choNhom.filter((sp) => thuocNhom(sp, nc.cay, n.id)).length;
  // Nhóm lớn đang chọn (ở /san-pham/) hoặc nhóm đang xem: cha của ô Loại.
  const lon = nc.phamVi === null ? (nhomChon ? (nhomChon.cha === null ? nhomChon : nc.cay.theoId.get(nhomChon.cha)) : undefined) : nc.cay.theoId.get(nc.phamVi);
  if (nc.phamVi === null) {
    const ds1 = nc.cay
      .con(null)
      .filter((n) => n.loaiNhom === "loai-thiet-bi")
      .map(luaChonNhom);
    truong.push({ khoa: "nhom", ten: "nhom", nhan: "Nhóm thiết bị", tatCa: "Tất cả nhóm", giaTri: lon?.slug ?? null, rong: null, ds: ds1, tap: choNhom.length });
  }
  if (lon) {
    const ds2 = nc.cay
      .con(lon.id)
      .filter(khongKhac)
      .map(luaChonNhom);
    truong.push({
      khoa: "loai",
      ten: "nhom",
      nhan: "Loại",
      tatCa: "Tất cả loại",
      giaTri: nhomChon && nhomChon.cha === lon.id ? nhomChon.slug : null,
      rong: nc.phamVi === null ? lon.slug : null,
      ds: ds2,
      tap: nc.phamVi === null ? dem(lon) : choNhom.length,
    });
  }
  const choHang = apLoc(ds, t, nc, "hang");
  truong.push({
    khoa: "hang",
    ten: "hang",
    nhan: "Hãng",
    tatCa: "Tất cả hãng",
    giaTri: t.hang,
    rong: null,
    ds: [...nc.hangTheoSlug.entries()].map(([slug, h]) => {
      const ids = new Set(h.ids);
      return { giaTri: slug, nhan: h.ten, so: choHang.filter((sp) => ids.has(id(sp.thuongHieu) ?? -1)).length };
    }),
    tap: choHang.length,
  });
  // Thuộc tính thông số: chỉ khi đã khoanh vào một nhóm (trang nhóm, hoặc đã chọn nhóm ở /san-pham/).
  if (lon) {
    const choMt = apLoc(ds, t, nc, "moiTruong");
    truong.push({
      khoa: "moiTruong",
      ten: "moiTruong",
      nhan: "Trong nhà / ngoài trời",
      tatCa: "Tất cả",
      giaTri: t.moiTruong,
      rong: null,
      ds: MOI_TRUONG.map((m) => ({ giaTri: m.giaTri, nhan: m.nhan, so: choMt.filter((sp) => hopMoiTruong(sp, m.giaTri)).length })),
      phu: `${choMt.filter((sp) => sp.moiTruong).length}/${choMt.length} sản phẩm có dữ liệu`,
      tap: choMt.length,
    });
    const choBuoc = apLoc(ds, t, nc, "buoc");
    truong.push({
      khoa: "buoc",
      ten: "buoc",
      nhan: "Bước điểm ảnh",
      tatCa: "Mọi bước điểm ảnh",
      giaTri: t.buoc,
      rong: null,
      ds: KHOANG_BUOC.map((k) => ({ giaTri: k.giaTri, nhan: k.nhan, so: choBuoc.filter((sp) => coBuocTrong(sp, k.giaTri)).length })),
      phu: `${choBuoc.filter((sp) => sp.buoc?.length).length}/${choBuoc.length} sản phẩm có dữ liệu`,
      tap: choBuoc.length,
    });
  }
  const hien: TruongLoc[] = truong
    .map((f) => ({ ...f, ds: f.ds.filter((x) => x.so > 0 || x.giaTri === f.giaTri) }))
    .filter(huuIch)
    .map((f) => ({ khoa: f.khoa, ten: f.ten, nhan: f.nhan, tatCa: f.tatCa, giaTri: f.giaTri, rong: f.rong, ds: f.ds, ...(f.phu ? { phu: f.phu } : {}) }));

  const chip: ChipLoc[] = [];
  const goc = { ...t, trang: 1 };
  if (nhomChon) {
    if (nc.phamVi === null && nhomChon.cha !== null && lon) {
      chip.push({ khoa: "nhom", nhan: lon.ten, t: { ...goc, nhom: null } });
      chip.push({ khoa: "loai", nhan: nhomChon.ten, t: { ...goc, nhom: lon.slug } });
    } else chip.push({ khoa: nc.phamVi === null ? "nhom" : "loai", nhan: nhomChon.ten, t: { ...goc, nhom: null } });
  }
  if (t.hang) chip.push({ khoa: "hang", nhan: nc.hangTheoSlug.get(t.hang)!.ten, t: { ...goc, hang: null } });
  if (t.moiTruong) chip.push({ khoa: "moiTruong", nhan: nhanMt(t.moiTruong), t: { ...goc, moiTruong: null } });
  if (t.buoc) chip.push({ khoa: "buoc", nhan: `Bước ${nhanKhoang(t.buoc).toLocaleLowerCase("vi")}`, t: { ...goc, buoc: null } });
  for (const [url, ma] of Object.entries(t.tt ?? {}))
    for (const m of ma) {
      const nhan = nhanChipTT(url, m);
      if (nhan) chip.push({ khoa: `${url}=${m}`, nhan, t: { ...goc, tt: { ...t.tt, [url]: ma.filter((x) => x !== m) } } });
    }

  return { t, boDi, kq, tong: ds.length, truong: hien, chip };
}

/** Trạng thái mới khi đổi một ô (về trang 1). Ô Nhóm thiết bị đổi thì Loại cũ tự rơi (cùng tham số `nhom`). */
export function doiTruong(t: ThamSoLoc, f: Pick<TruongLoc, "ten" | "rong">, giaTri: string): ThamSoLoc {
  return { ...t, [f.ten]: giaTri || f.rong, trang: 1 };
}

/** Thứ tự kết quả: hãng theo thứ tự ô Hãng (hãng chính trước — sếp 21/11), nhóm theo sườn, rồi tên kiểu số (P2 < P2.5 < P10, 28/11). */
export function sapXep(ds: SpLoc[], nc: NguCanh): SpLoc[] {
  const thuHang = new Map<number, number>();
  [...nc.hangTheoSlug.values()].forEach((h, i) => h.ids.forEach((x) => thuHang.set(x, i)));
  const th = (x: SpLoc) => thuHang.get(id(x.thuongHieu) ?? -1) ?? thuHang.size;
  const tn = (x: SpLoc) => nc.cay.theoId.get(id(x.nhomChinh) ?? -1)?.thuTu ?? 1000;
  return [...ds].sort((a, b) => th(a) - th(b) || tn(a) - tn(b) || soSanhTen(a.ten, b.ten) || a.id - b.id);
}

/** Xếp theo lựa chọn của khách: tên kiểu số, bước điểm ảnh nhỏ nhất (model chưa có bước xuống cuối), mặc định `sapXep`. */
export function sapXepTheo(ds: SpLoc[], nc: NguCanh, sx?: SapXepLoc): SpLoc[] {
  if (sx === "ten") return [...ds].sort((a, b) => soSanhTen(a.ten, b.ten) || a.id - b.id);
  if (sx === "buoc") {
    const min = (x: SpLoc) => (x.buoc?.length ? Math.min(...x.buoc) : Number.POSITIVE_INFINITY);
    return [...ds].sort((a, b) => min(a) - min(b) || soSanhTen(a.ten, b.ten) || a.id - b.id);
  }
  return sapXep(ds, nc);
}

/**
 * So tên có số thập phân theo giá trị (rà 28/11): P1.25 < P1.5625 < P1.875 < P2 < P2.5 < P10. `localeCompare` với `numeric`
 * coi "5625" và "875" là số nguyên nên đặt P1.875 trước P1.5625. Phần chữ so theo tiếng Việt, không phân biệt hoa thường.
 */
export function soSanhTen(a: string, b: string): number {
  const tach = (s: string) => s.split(/(\d+(?:[.,]\d+)?)/).filter((x) => x !== "");
  const x = tach(a);
  const y = tach(b);
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const so = /^\d/.test(x[i]) && /^\d/.test(y[i]);
    const c = so ? Number(x[i].replace(",", ".")) - Number(y[i].replace(",", ".")) : x[i].localeCompare(y[i], "vi", { sensitivity: "base" });
    if (c) return c;
  }
  return x.length - y.length;
}
