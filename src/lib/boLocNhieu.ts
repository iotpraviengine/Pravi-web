/**
 * Bộ lọc nhiều lựa chọn cho trang /san-pham/ (người dùng duyệt 28/11: vào là thấy sản phẩm, đổi lọc là ra ngay sản phẩm khớp).
 * Học theo cách lọc của B&H, DigiKey và nguyên tắc Baymard: mỗi lựa chọn có số đếm (đếm trên tập đã áp MỌI ô khác, nên số luôn
 * bằng số kết quả khi bấm), lựa chọn 0 kết quả làm mờ chứ không ẩn, Hãng và Loại chọn được nhiều giá trị (trong một ô: HOẶC; giữa
 * các ô: VÀ), ô thông số riêng chỉ hiện khi đã chọn một nhóm thiết bị có dữ liệu, sắp xếp tách khỏi lọc.
 * Trang nhóm và trang hãng vẫn dùng bộ lọc một lựa chọn (boLocSanPham.ts) — tệp này chỉ dùng lại các hàm thuần của nó.
 * URL: ?nhom=<nhóm lớn>&loai=<nhóm con>&loai=…&hang=…&hang=…&moiTruong=…&buoc=…&sx=…&trang=… Đường dẫn cũ ?nhom=<nhóm con>
 * vẫn hiểu (đổi thành nhóm lớn + loại).
 */
import { coBuocTrong, hopMoiTruong, KHOANG_BUOC, MOI_TRUONG, sapXepTheo, thuocNhom, type MoiTruong, type NguCanh, type SpLoc } from "./boLocSanPham";
import type { NutNhom } from "./cayNhom";
import { coDieuKienTT, docDieuKienTT, ghiDieuKienTT, HO_SO_LOC, hoSoCua, hopDieuKienTT, nhanChipTT, tinhOThongSo, type DieuKienTT, type OThongSo } from "./hoSoLoc";
import { NHOM_AN, NHOM_CON_AN } from "./nhomAn";

export { NHOM_AN };

export type KieuSapXep = "mac-dinh" | "ten" | "buoc";
export const SAP_XEP: { giaTri: KieuSapXep; nhan: string }[] = [
  { giaTri: "mac-dinh", nhan: "Hãng chính trước" },
  { giaTri: "ten", nhan: "Tên A → Z" },
  { giaTri: "buoc", nhan: "Bước điểm ảnh nhỏ → lớn" },
];

export type ThamSoNhieu = {
  nhom: string | null;
  loai: string[];
  hang: string[];
  moiTruong: MoiTruong | null;
  buoc: string | null;
  /** Thông số theo loại (05/12, src/lib/hoSoLoc.ts): `f.<hồ sơ>.<thuộc tính>` → mã khoảng. */
  tt: DieuKienTT;
  sx: KieuSapXep;
  trang: number;
};

const SLUG = /^[a-z0-9-]{1,120}$/;
const nhieu = (v: string | string[] | undefined) => (Array.isArray(v) ? v : typeof v === "string" ? [v] : []).map((x) => x.trim()).filter((x) => SLUG.test(x));
const mot = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";

const id = (x: unknown): number | null => (x === null || x === undefined ? null : Number(typeof x === "object" ? (x as { id: number | string }).id : x));
// Nhóm lớn không bày ở /san-pham/ (src/lib/nhomAn.ts): không có trong ô Nhóm, sản phẩm không vào lưới; ?nhom=man-hinh-led cũ = không lọc.
const goc = (nc: NguCanh) => nc.cay.con(null).filter((n) => n.loaiNhom === "loai-thiet-bi" && !NHOM_AN.has(n.slug));
/** Bỏ sản phẩm thuộc các nhóm ẩn. */
export function boNhomAn(ds: SpLoc[], nc: NguCanh): SpLoc[] {
  const an = [...nc.cay.theoId.values()].filter((n) => (n.cha === null && NHOM_AN.has(n.slug)) || (n.cha !== null && NHOM_CON_AN.has(n.slug)));
  return an.length ? ds.filter((sp) => !an.some((n) => thuocNhom(sp, nc.cay, n.id))) : ds;
}
const conCua = (nc: NguCanh, n: NutNhom) => nc.cay.con(n.id).filter((c) => c.loaiNhom !== "khac");
const theoSlug = (nc: NguCanh, slug: string) => [...nc.cay.theoId.values()].find((x) => x.slug === slug);

/** Đọc URL và làm sạch theo dữ liệu: giá trị lạ bỏ im lặng; ?nhom=<nhóm con> (đường dẫn cũ) → nhóm lớn + loại. */
export function docThamSoNhieu(sp: Record<string, string | string[] | undefined>, nc: NguCanh): ThamSoNhieu {
  const lon = new Set(goc(nc).map((n) => n.slug));
  let nhom: string | null = null;
  const loai: string[] = [];
  for (const s of [...nhieu(sp.nhom), ...nhieu(sp.loai)]) {
    const n = theoSlug(nc, s);
    if (!n) continue;
    if (lon.has(n.slug)) nhom ??= n.slug;
    else {
      const cha = n.cha !== null ? nc.cay.theoId.get(n.cha) : undefined;
      if (cha && lon.has(cha.slug) && n.loaiNhom !== "khac") {
        nhom ??= cha.slug;
        // 05/12 (người dùng): danh mục con cùng cấp chọn MỘT — link cũ nhiều giá trị lấy giá trị hợp lệ đầu tiên, không báo lỗi.
        if (cha.slug === nhom && !loai.length) loai.push(n.slug);
      }
    }
  }
  const hang = [...new Set(nhieu(sp.hang))].filter((h) => nc.hangTheoSlug.has(h));
  const mt = mot(sp.moiTruong);
  const buoc = mot(sp.buoc);
  const sx = mot(sp.sx);
  const trang = Number(mot(sp.trang) || "1");
  return {
    nhom,
    loai,
    hang,
    moiTruong: MOI_TRUONG.some((m) => m.giaTri === mt) ? (mt as MoiTruong) : null,
    buoc: KHOANG_BUOC.some((k) => k.giaTri === buoc) ? buoc : null,
    tt: docDieuKienTT(sp),
    sx: SAP_XEP.some((x) => x.giaTri === sx) ? (sx as KieuSapXep) : "mac-dinh",
    trang: Number.isInteger(trang) && trang >= 1 ? trang : 1,
  };
}

export const coLocNhieu = (t: ThamSoNhieu) => Boolean(t.nhom || t.loai.length || t.hang.length || t.moiTruong || t.buoc || coDieuKienTT(t.tt));

/** Chuỗi truy vấn chuẩn (thứ tự cố định, bỏ mặc định) — một URL cho một trạng thái. */
export function chuoiNhieu(t: Partial<ThamSoNhieu>): string {
  const p = new URLSearchParams();
  if (t.nhom) p.set("nhom", t.nhom);
  for (const l of t.loai ?? []) p.append("loai", l);
  for (const h of t.hang ?? []) p.append("hang", h);
  if (t.moiTruong) p.set("moiTruong", t.moiTruong);
  if (t.buoc) p.set("buoc", t.buoc);
  ghiDieuKienTT(p, t.tt);
  if (t.sx && t.sx !== "mac-dinh") p.set("sx", t.sx);
  if (t.trang && t.trang > 1) p.set("trang", String(t.trang));
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** `f.…`: một ô thông số theo loại (khóa URL). */
type Khoa = "nhom" | "loai" | "hang" | "moiTruong" | "buoc" | `f.${string}`;

/** Áp mọi điều kiện trừ ô `bo` ("nhom" bỏ cả nhóm lẫn loại). */
export function apNhieu(ds: SpLoc[], t: ThamSoNhieu, nc: NguCanh, bo?: Khoa): SpLoc[] {
  const nhom = bo !== "nhom" && t.nhom ? theoSlug(nc, t.nhom) : undefined;
  const loai = bo !== "nhom" && bo !== "loai" ? t.loai.map((s) => theoSlug(nc, s)).filter((n): n is NutNhom => Boolean(n)) : [];
  const hang = bo !== "hang" && t.hang.length ? new Set(t.hang.flatMap((h) => nc.hangTheoSlug.get(h)?.ids ?? [])) : null;
  return ds.filter(
    (sp) =>
      (!nhom || thuocNhom(sp, nc.cay, nhom.id)) &&
      (!loai.length || loai.some((l) => thuocNhom(sp, nc.cay, l.id))) &&
      (!hang || hang.has(id(sp.thuongHieu) ?? -1)) &&
      (bo === "moiTruong" || !t.moiTruong || hopMoiTruong(sp, t.moiTruong)) &&
      (bo === "buoc" || !t.buoc || coBuocTrong(sp, t.buoc)) &&
      hopDieuKienTT(sp, t.tt, nc.cay, bo),
  );
}

export type LuaChonNhieu = { giaTri: string; nhan: string; so: number; chon: boolean };
export type NhomNhieu = LuaChonNhieu & { con: LuaChonNhieu[] };
export type ChipNhieu = { khoa: Khoa; nhan: string; t: ThamSoNhieu };

export type KetQuaNhieu = {
  t: ThamSoNhieu;
  /** Đã áp mọi điều kiện, đã sắp xếp (chưa phân trang). */
  kq: SpLoc[];
  tong: number;
  /** Số sản phẩm khi bỏ ô nhóm (dòng "Tất cả"). */
  soTatCa: number;
  nhom: NhomNhieu[];
  hang: LuaChonNhieu[];
  /** Ô thông số: chỉ khi đã chọn nhóm và nhóm có dữ liệu đã đối chiếu. `phu`: "x/y sản phẩm có dữ liệu". */
  moiTruong: { ds: LuaChonNhieu[]; phu: string } | null;
  buoc: { ds: LuaChonNhieu[]; phu: string } | null;
  /** Ô thông số theo loại (chỉ khi đã chọn nhóm), theo thứ tự hồ sơ. */
  thongSo: OThongSo[];
  /** Phạm vi còn sản phẩm KHÔNG thuộc hồ sơ của các ô thông số (vd tích cả Card nhận): cụm phải có tiêu đề + ghi chú. */
  thongSoTron: boolean;
  /** Đang lọc thông số mà kết quả còn loại khác: số theo loại + lối "Chỉ xem <loại>" (spec 05/12). */
  ghiChuTT: { theoLoai: { nhan: string; so: number }[]; chiXem: { nhan: string; t: ThamSoNhieu }[] } | null;
  chip: ChipNhieu[];
};

export function sapXepNhieu(ds: SpLoc[], nc: NguCanh, sx: KieuSapXep): SpLoc[] {
  return sapXepTheo(ds, nc, sx === "mac-dinh" ? undefined : sx);
}

export function tinhNhieu(tatCa: SpLoc[], t0: ThamSoNhieu, nc: NguCanh): KetQuaNhieu {
  const ds = boNhomAn(tatCa, nc);
  // Phạm vi nhóm + loại (chưa áp hãng, thông số): ô thông số chỉ hiện khi đã chọn nhóm; bỏ điều kiện của loại không còn trong
  // phạm vi (đổi nhóm/loại) — một trạng thái, một URL.
  const phamVi = t0.nhom ? apNhieu(ds, { ...t0, hang: [], moiTruong: null, buoc: null, tt: {} }, nc) : [];
  const ttSach = Object.fromEntries(
    Object.entries(t0.tt).filter(([url]) => {
      const hs = HO_SO_LOC.find((h) => url.startsWith(`f.${h.id}.`));
      return hs && phamVi.some((sp) => hoSoCua(sp, nc.cay)?.id === hs.id);
    }),
  );
  const t: ThamSoNhieu = { ...t0, tt: ttSach };
  const kq = sapXepNhieu(apNhieu(ds, t, nc), nc, t.sx);
  const choNhom = apNhieu(ds, t, nc, "nhom");
  const choLoai = apNhieu(ds, t, nc, "loai");
  const dem = (tap: SpLoc[], n: NutNhom) => tap.filter((sp) => thuocNhom(sp, nc.cay, n.id)).length;
  const nhom: NhomNhieu[] = goc(nc)
    .filter((n) => ds.some((sp) => thuocNhom(sp, nc.cay, n.id)))
    .map((n) => ({
      giaTri: n.slug,
      nhan: n.ten,
      so: dem(choNhom, n),
      chon: t.nhom === n.slug,
      con: t.nhom === n.slug ? conCua(nc, n).map((c) => ({ giaTri: c.slug, nhan: c.ten, so: dem(choLoai, c), chon: t.loai.includes(c.slug) })).filter((c) => c.so > 0 || c.chon) : [],
    }));
  const choHang = apNhieu(ds, t, nc, "hang");
  const hang: LuaChonNhieu[] = [...nc.hangTheoSlug.entries()]
    .map(([slug, h]) => {
      const ids = new Set(h.ids);
      return { giaTri: slug, nhan: h.ten, so: choHang.filter((sp) => ids.has(id(sp.thuongHieu) ?? -1)).length, chon: t.hang.includes(slug) };
    })
    // Hãng không có sản phẩm nào trong nhóm đang xem thì không liệt kê; có nhưng 0 với các ô khác thì làm mờ.
    .filter((x) => x.chon || apNhieu(ds, { ...t, hang: [], moiTruong: null, buoc: null, loai: [] }, nc).some((sp) => nc.hangTheoSlug.get(x.giaTri)!.ids.includes(id(sp.thuongHieu) ?? -1)));
  let moiTruong: KetQuaNhieu["moiTruong"] = null;
  let buoc: KetQuaNhieu["buoc"] = null;
  // Ô màn LED (05/12): xét đúng loại đang tích (không bỏ "loai") và cần ≥ 5 sản phẩm, ≥ 50 % có dữ liệu — trước đây chỉ cần
  // MỘT sản phẩm của cả nhóm lớn có bước là hiện, nên tích Bộ xử lý + Card nhận vẫn thấy "Bước điểm ảnh" (0/67).
  const duDuLieu = (co: (sp: SpLoc) => boolean) => phamVi.length >= 5 && phamVi.filter(co).length * 2 >= phamVi.length;
  if (t.nhom) {
    if (t.moiTruong || duDuLieu((sp) => Boolean(sp.moiTruong))) {
      const tap = apNhieu(ds, t, nc, "moiTruong");
      moiTruong = {
        ds: MOI_TRUONG.map((m) => ({ giaTri: m.giaTri, nhan: m.nhan, so: tap.filter((sp) => hopMoiTruong(sp, m.giaTri)).length, chon: t.moiTruong === m.giaTri })),
        phu: `${tap.filter((sp) => sp.moiTruong).length}/${tap.length} sản phẩm có dữ liệu theo tài liệu hãng`,
      };
    }
    if (t.buoc || duDuLieu((sp) => Boolean(sp.buoc?.length))) {
      const tap = apNhieu(ds, t, nc, "buoc");
      buoc = {
        ds: KHOANG_BUOC.map((k) => ({ giaTri: k.giaTri, nhan: k.nhan, so: tap.filter((sp) => coBuocTrong(sp, k.giaTri)).length, chon: t.buoc === k.giaTri })),
        phu: `${tap.filter((sp) => sp.buoc?.length).length}/${tap.length} sản phẩm có dữ liệu theo tài liệu hãng`,
      };
    }
  }
  const thongSo = t.nhom ? tinhOThongSo(phamVi, t.tt, nc.cay, (url) => apNhieu(ds, t, nc, url as Khoa)) : [];
  const hsHien = new Set(thongSo.map((o) => o.hoSo));
  const thongSoTron = thongSo.length > 0 && phamVi.some((sp) => !hsHien.has(hoSoCua(sp, nc.cay)?.id ?? ""));
  const goc0 = { ...t, trang: 1 };
  const chip: ChipNhieu[] = [];
  const nNhom = t.nhom ? theoSlug(nc, t.nhom) : undefined;
  if (nNhom) chip.push({ khoa: "nhom", nhan: nNhom.ten, t: { ...goc0, nhom: null, loai: [], moiTruong: null, buoc: null, tt: {} } });
  for (const l of t.loai) chip.push({ khoa: "loai", nhan: theoSlug(nc, l)?.ten ?? l, t: { ...goc0, loai: t.loai.filter((x) => x !== l) } });
  for (const h of t.hang) chip.push({ khoa: "hang", nhan: nc.hangTheoSlug.get(h)?.ten ?? h, t: { ...goc0, hang: t.hang.filter((x) => x !== h) } });
  if (t.moiTruong) chip.push({ khoa: "moiTruong", nhan: MOI_TRUONG.find((m) => m.giaTri === t.moiTruong)!.nhan, t: { ...goc0, moiTruong: null } });
  if (t.buoc) chip.push({ khoa: "buoc", nhan: `Bước ${KHOANG_BUOC.find((k) => k.giaTri === t.buoc)!.nhan.toLocaleLowerCase("vi")}`, t: { ...goc0, buoc: null } });
  for (const [url, ma] of Object.entries(t.tt))
    for (const m of ma) {
      const nhan = nhanChipTT(url, m);
      if (nhan) chip.push({ khoa: url as Khoa, nhan, t: { ...goc0, tt: { ...t.tt, [url]: ma.filter((x) => x !== m) } } });
    }
  // Thông số chỉ lọc loại tương ứng: nếu kết quả còn loại khác, nói rõ số theo loại và cho lối "Chỉ xem <loại>".
  let ghiChuTT: KetQuaNhieu["ghiChuTT"] = null;
  if (nNhom && coDieuKienTT(t.tt)) {
    const theoLoai = conCua(nc, nNhom)
      .map((c) => ({ nhan: c.ten, so: kq.filter((sp) => thuocNhom(sp, nc.cay, c.id)).length }))
      .filter((x) => x.so > 0);
    const hsDang = HO_SO_LOC.filter((h) => Object.keys(t.tt).some((u) => u.startsWith(`f.${h.id}.`)));
    const chiXem = hsDang
      .map((h) => conCua(nc, nNhom).find((c) => h.nhom.includes(c.slug)))
      .filter((c): c is NutNhom => Boolean(c))
      .filter((c) => !(t.loai.length === 1 && t.loai[0] === c.slug))
      .map((c) => ({ nhan: c.ten, t: { ...goc0, loai: [c.slug] } }));
    if (theoLoai.length > 1) ghiChuTT = { theoLoai, chiXem };
  }
  return { t, kq, tong: ds.length, soTatCa: choNhom.length, nhom, hang, moiTruong, buoc, thongSo, thongSoTron, ghiChuTT, chip };
}
