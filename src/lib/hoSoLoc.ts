/**
 * Hồ sơ lọc theo loại thiết bị (05/12/2026, phương án chốt cùng Codex — .scratch/bo-loc-thong-minh/spec.md).
 *
 * - Mỗi loại thiết bị (xác định bằng `nhomChinh` của sản phẩm, không suy từ tên/hãng) có thuộc tính lọc riêng: bộ xử lý → tải điểm
 *   ảnh, số cổng Ethernet ra; máy tạo khói, đèn Par → công suất điện. Bước điểm ảnh / môi trường vẫn ở boLocSanPham.ts (màn LED).
 * - Chỉ đọc hàng thông số ĐÃ ĐỐI CHIẾU (thongSoCongKhai — hiến pháp II). Bộ đọc theo NGHĨA của hàng, không "lấy số đầu tiên":
 *   tải lấy sức tải cả máy (bỏ "mỗi cổng"), cổng chỉ đếm cổng Ethernet ra, công suất là điện tiêu thụ cả máy (bỏ LED, hệ số, %).
 *   Ca mơ hồ ("4Kx2K", "1,050 W", số không đơn vị) → bỏ, không đoán.
 * - Khoảng cố định [tu, den), nhãn đầy đủ; mã khoảng nằm trên URL nên không đổi khi thêm sản phẩm.
 * - Ngữ nghĩa khi nhiều loại cùng hiện: điều kiện của hồ sơ A chỉ thu hẹp sản phẩm loại A; sản phẩm loại khác giữ nguyên.
 * Tệp thuần (không đọc DB): dùng ở máy chủ và trong kiểm thử.
 */
import type { CayNhom } from "./cayNhom";
import { thongSoCongKhai, type HangThongSo } from "./thongSoCongKhai";

export type KhoaThuocTinh = "tai" | "cong" | "cs";
export type Khoang = { id: string; nhan: string; tu: number; den: number };
/** `phuToiThieu`: ngưỡng độ phủ riêng (mặc định NGUONG.phuToiThieu). */
export type ThuocTinhLoc = { khoa: KhoaThuocTinh; nhan: string; chip: string; khoang: Khoang[]; phuToiThieu?: number };
export type HoSoLoc = { id: string; nhan: string; nhom: string[]; thuocTinh: ThuocTinhLoc[] };

const TRIEU = 1_000_000;
const VO_CUC = Number.POSITIVE_INFINITY;

export const HO_SO_LOC: HoSoLoc[] = [
  {
    id: "bxl",
    nhan: "Bộ xử lý hình ảnh",
    nhom: ["bo-xu-ly-hinh-anh"],
    thuocTinh: [
      {
        khoa: "tai",
        nhan: "Tải điểm ảnh",
        chip: "Tải",
        // Người dùng yêu cầu rõ (05/12); đo 05/12: 27/67 có số tải cả máy (thiếu: model không ghi tải, Magnimage ghi "4Kx2K", dòng
        // MCTRL chỉ ghi tải mỗi cổng). Hạ ngưỡng còn 40 %, ô vẫn ghi "Có thông số ở X/Y" — bổ sung dữ liệu thì độ phủ tăng.
        phuToiThieu: 0.4,
        khoang: [
          { id: "duoi-1", nhan: "Dưới 1 triệu điểm ảnh", tu: 0, den: 1 * TRIEU },
          { id: "1-4", nhan: "Từ 1 đến dưới 4 triệu", tu: 1 * TRIEU, den: 4 * TRIEU },
          { id: "4-8", nhan: "Từ 4 đến dưới 8 triệu", tu: 4 * TRIEU, den: 8 * TRIEU },
          { id: "8-13", nhan: "Từ 8 đến dưới 13 triệu", tu: 8 * TRIEU, den: 13 * TRIEU },
          { id: "tu-13", nhan: "Từ 13 triệu trở lên", tu: 13 * TRIEU, den: VO_CUC },
        ],
      },
      {
        khoa: "cong",
        nhan: "Cổng Ethernet ra",
        chip: "Cổng Ethernet ra",
        khoang: [
          { id: "1-4", nhan: "1 đến 4 cổng", tu: 1, den: 5 },
          { id: "5-8", nhan: "5 đến 8 cổng", tu: 5, den: 9 },
          { id: "9-16", nhan: "9 đến 16 cổng", tu: 9, den: 17 },
          { id: "tu-17", nhan: "Từ 17 cổng trở lên", tu: 17, den: VO_CUC },
        ],
      },
    ],
  },
  {
    id: "khoi",
    nhan: "Máy tạo khói",
    nhom: ["may-tao-khoi"],
    thuocTinh: [
      {
        khoa: "cs",
        nhan: "Công suất điện",
        chip: "Công suất",
        khoang: [
          { id: "duoi-500", nhan: "Dưới 500 W", tu: 0, den: 500 },
          { id: "500-1000", nhan: "Từ 500 đến dưới 1.000 W", tu: 500, den: 1000 },
          { id: "1000-2000", nhan: "Từ 1.000 đến dưới 2.000 W", tu: 1000, den: 2000 },
          { id: "2000-3000", nhan: "Từ 2.000 đến dưới 3.000 W", tu: 2000, den: 3000 },
          { id: "tu-3000", nhan: "Từ 3.000 W trở lên", tu: 3000, den: VO_CUC },
        ],
      },
    ],
  },
  {
    id: "par",
    nhan: "Đèn Par LED",
    nhom: ["den-par-led"],
    thuocTinh: [
      {
        khoa: "cs",
        nhan: "Công suất điện",
        chip: "Công suất",
        khoang: [
          { id: "duoi-100", nhan: "Dưới 100 W", tu: 0, den: 100 },
          { id: "100-200", nhan: "Từ 100 đến dưới 200 W", tu: 100, den: 200 },
          { id: "200-400", nhan: "Từ 200 đến dưới 400 W", tu: 200, den: 400 },
          { id: "400-800", nhan: "Từ 400 đến dưới 800 W", tu: 400, den: 800 },
          { id: "tu-800", nhan: "Từ 800 W trở lên", tu: 800, den: VO_CUC },
        ],
      },
    ],
  },
];

/** Khóa URL của một thuộc tính: `f.<hồ sơ>.<thuộc tính>`, ví dụ `f.bxl.tai`. */
export const khoaUrl = (hs: HoSoLoc, tt: ThuocTinhLoc) => `f.${hs.id}.${tt.khoa}`;
export const DS_KHOA_URL: { url: string; hs: HoSoLoc; tt: ThuocTinhLoc }[] = HO_SO_LOC.flatMap((hs) => hs.thuocTinh.map((tt) => ({ url: khoaUrl(hs, tt), hs, tt })));
export const timKhoaUrl = (url: string) => DS_KHOA_URL.find((x) => x.url === url);

// ---------------------------------------------------------------------------------------------------------------------------
// Đọc số

/**
 * Một số trong chuỗi tiếng Việt/Anh: "2.000" và "650.000" là nghìn (nhóm 3 chữ số), "6,5" và "10.4" là thập phân, "35389440"
 * nguyên. "1,050" (dấu phẩy + đúng 3 chữ số) mơ hồ → null.
 */
export function docSoVi(s: string): number | null {
  const m = s.trim().match(/^\d{1,3}(?:[.,]\d{3})+(?![\d.,])|^\d+(?:[.,]\d+)?/);
  if (!m) return null;
  const t = m[0];
  if (/^\d{1,3}(,\d{3})+$/.test(t)) return null;
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ""));
  const n = Number(t.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

const chuan = (s: string) => s.normalize("NFC").toLowerCase();

/** Tải điểm ảnh của CẢ MÁY (pixel). Bỏ "mỗi cổng"; "4Kx2K" mơ hồ. Nhiều hàng (DP/HDMI, DVI) → các giá trị, lọc theo bất kỳ. */
export function docTaiDiemAnh(hang: HangThongSo[]): number[] {
  const out = new Set<number>();
  for (const h of hang) {
    const ten = chuan(h.ten);
    if (!/(khả năng tải|dung lượng tải|sức tải tối đa|hỗ trợ tải)/.test(ten) || /mỗi (cổng|card)|per port|\(w\*h\)/.test(ten)) continue;
    const gt = chuan(`${h.giaTri} ${h.donVi ?? ""}`);
    if (/\dk\s*[x×]/.test(gt)) continue; // "4Kx2K": không tự quy ước K
    const so = docSoVi(gt);
    if (so === null) continue;
    const pixel = /triệu/.test(gt) ? so * TRIEU : /(điểm|pixel|px)/.test(gt) ? so : null;
    if (pixel !== null && pixel >= 10_000 && pixel < 1_000 * TRIEU) out.add(Math.round(pixel));
  }
  return [...out].sort((a, b) => a - b);
}

/** Số cổng Ethernet ra: hàng/giá trị phải nói Ethernet/Gigabit; số đứng đầu giá trị ("16x Gigabit Ethernet", "6 cổng Gigabit"). */
export function docCongEthernet(hang: HangThongSo[]): number[] {
  const out = new Set<number>();
  for (const h of hang) {
    const ten = chuan(h.ten);
    const gt = chuan(h.giaTri);
    if (/(quang|opt|audio|âm thanh|hdmi|dp |mỗi)/.test(ten)) continue;
    const laCong = /cổng|output/.test(ten) && /(ethernet|gigabit)/.test(`${ten} ${gt}`);
    if (!laCong || /(vào|input)/.test(ten)) continue;
    const m = gt.match(/^\s*(\d{1,3})\s*(?:x|×)?\s*(?:cổng)?\s*(?:ethernet|gigabit|5gbps|neutrik|cổng|$)/);
    if (!m) continue;
    const so = Number(m[1]);
    if (so >= 1 && so <= 200) out.add(so);
  }
  return [...out].sort((a, b) => a - b);
}

/** Công suất điện cả máy (W): "Công suất", "… tiêu thụ (tổng)", "… định mức", "… tối đa"; bỏ LED, hệ số, nguồn sáng, % … */
export function docCongSuatDien(hang: HangThongSo[]): number[] {
  const out = new Set<number>();
  for (const h of hang) {
    const ten = chuan(h.ten);
    if (!/^công suất/.test(ten) || /(led|mỗi|hệ số|nguồn sáng|bóng|laser|chịu tải|quạt|%)/.test(ten)) continue;
    const gt = chuan(`${h.giaTri} ${h.donVi ?? ""}`);
    if (/w\s*\/\s*m/.test(gt) || /\d\s*-\s*\d+.*-/.test(h.giaTri)) continue; // W/m², danh sách mức "15-25-35W"
    const so = docSoVi(gt.replace(/^(tối đa|khoảng)\s*/, ""));
    if (so === null) continue;
    const w = /\bkw\b|\dkw/.test(gt) ? so * 1000 : /\bw\b|\dw\b|\dw$/.test(gt) ? so : null;
    if (w !== null && w > 0 && w < 100_000) out.add(w);
  }
  return [...out].sort((a, b) => a - b);
}

const BO_DOC: Record<KhoaThuocTinh, (h: HangThongSo[]) => number[]> = { tai: docTaiDiemAnh, cong: docCongEthernet, cs: docCongSuatDien };

/** Mọi thuộc tính đọc được của một sản phẩm (chỉ hàng đã đối chiếu). Không gắn hồ sơ — hồ sơ quyết khi lọc. */
export function suyThuocTinhTheoLoai(thongSo: HangThongSo[] | null | undefined): Partial<Record<KhoaThuocTinh, number[]>> {
  const hang = thongSoCongKhai(thongSo);
  const out: Partial<Record<KhoaThuocTinh, number[]>> = {};
  for (const k of Object.keys(BO_DOC) as KhoaThuocTinh[]) {
    const v = BO_DOC[k](hang);
    if (v.length) out[k] = v;
  }
  return out;
}

export const trongKhoangSo = (v: number, k: Khoang) => v >= k.tu && v < k.den;

// ---------------------------------------------------------------------------------------------------------------------------
// Hồ sơ của sản phẩm, điều kiện lọc

type SpCoTT = { id: number; nhomChinh?: unknown; tt?: Partial<Record<KhoaThuocTinh, number[]>> | null };
const idRef = (x: unknown): number | null => (x === null || x === undefined ? null : Number(typeof x === "object" ? (x as { id: number | string }).id : x));

const boNhoHoSo = new WeakMap<CayNhom, Map<number, HoSoLoc>>();
/** Bảng id nhóm (nhóm của hồ sơ và mọi nhóm cháu) → hồ sơ. */
function bangHoSo(cay: CayNhom): Map<number, HoSoLoc> {
  let b = boNhoHoSo.get(cay);
  if (!b) {
    b = new Map();
    for (const hs of HO_SO_LOC)
      for (const n of cay.theoId.values()) if (hs.nhom.includes(n.slug)) for (const c of cay.conChau(n.id)) b.set(c, hs);
    boNhoHoSo.set(cay, b);
  }
  return b;
}

/** Hồ sơ của sản phẩm theo `nhomChinh` (không có nhóm chính → không thuộc hồ sơ nào). */
export const hoSoCua = (sp: SpCoTT, cay: CayNhom): HoSoLoc | undefined => {
  const n = idRef(sp.nhomChinh);
  return n === null ? undefined : bangHoSo(cay).get(n);
};

/** Điều kiện thông số: khóa URL → mã khoảng đã chọn (một ô nhiều khoảng = HOẶC). */
export type DieuKienTT = Record<string, string[]>;

/** Đọc điều kiện từ tham số URL: chỉ khóa và mã khoảng có trong hồ sơ; bỏ trùng, giữ thứ tự khai báo (một trạng thái, một URL). */
export function docDieuKienTT(sp: Record<string, string | string[] | undefined>): DieuKienTT {
  const out: DieuKienTT = {};
  for (const { url, tt } of DS_KHOA_URL) {
    const v = sp[url];
    const ds = (Array.isArray(v) ? v : typeof v === "string" ? [v] : []).map((x) => x.trim());
    const hop = tt.khoang.filter((k) => ds.includes(k.id)).map((k) => k.id);
    if (hop.length) out[url] = hop;
  }
  return out;
}

export const coDieuKienTT = (d: DieuKienTT | undefined) => Boolean(d && Object.values(d).some((x) => x.length));

export function ghiDieuKienTT(p: URLSearchParams, d: DieuKienTT | undefined) {
  for (const { url } of DS_KHOA_URL) for (const v of d?.[url] ?? []) p.append(url, v);
}

/**
 * Sản phẩm thỏa điều kiện thông số: mỗi khóa đang bật chỉ xét sản phẩm thuộc đúng hồ sơ của khóa (sản phẩm loại khác qua);
 * sản phẩm đúng hồ sơ phải có ÍT NHẤT một giá trị nằm trong một khoảng đã chọn. `bo`: khóa bỏ qua (tính số đếm của chính ô đó).
 */
export function hopDieuKienTT(sp: SpCoTT, d: DieuKienTT | undefined, cay: CayNhom, bo?: string): boolean {
  if (!d) return true;
  let hs: HoSoLoc | undefined | null = null;
  for (const [url, ma] of Object.entries(d)) {
    if (url === bo || !ma.length) continue;
    const x = timKhoaUrl(url);
    if (!x) continue;
    if (hs === null) hs = hoSoCua(sp, cay);
    if (hs?.id !== x.hs.id) continue;
    const ks = x.tt.khoang.filter((k) => ma.includes(k.id));
    if (!(sp.tt?.[x.tt.khoa] ?? []).some((v) => ks.some((k) => trongKhoangSo(v, k)))) return false;
  }
  return true;
}

/** Nhãn chip đầy đủ: "Bộ xử lý hình ảnh · Tải từ 8 đến dưới 13 triệu". */
export function nhanChipTT(url: string, ma: string): string | null {
  const x = timKhoaUrl(url);
  const k = x?.tt.khoang.find((y) => y.id === ma);
  return x && k ? `${x.hs.nhan} · ${x.tt.chip}: ${k.nhan.charAt(0).toLocaleLowerCase("vi")}${k.nhan.slice(1)}` : null;
}

/** Ngưỡng hiện một ô (spec): ≥ 5 sản phẩm của hồ sơ trong phạm vi, ≥ 50 % có dữ liệu, ≥ 2 khoảng có sản phẩm. */
/** hoSoToiThieu (rà soát 07/12 mục 6): ô thông số chỉ hiện khi gần như cả phạm vi cùng một loại hồ sơ (đã chọn đúng loại) —
 * nhóm cha "Tất cả" gồm cả switcher, card nhận (67/106 là bộ xử lý video) thì không hiện "Tải điểm ảnh". */
export const NGUONG = { soToiThieu: 5, phuToiThieu: 0.5, khoangToiThieu: 2, hoSoToiThieu: 0.9 };

export type OThongSo = {
  url: string;
  hoSo: string;
  nhanHoSo: string;
  nhan: string;
  /** "Có thông số ở 34/67 sản phẩm". */
  phu: string;
  ds: { giaTri: string; nhan: string; so: number; chon: boolean }[];
};

/**
 * Các ô thông số nên hiện cho phạm vi `phamVi` (sản phẩm đã khoanh theo nhóm/loại, CHƯA áp hãng/thông số). `dem(url)`: tập để
 * đếm cho ô `url` (đã áp mọi điều kiện khác trừ chính ô đó). Ô đang có lựa chọn luôn hiện (để bỏ được).
 */
export function tinhOThongSo(phamVi: SpCoTT[], d: DieuKienTT, cay: CayNhom, dem: (url: string) => SpCoTT[]): OThongSo[] {
  const out: OThongSo[] = [];
  for (const hs of HO_SO_LOC) {
    const cua = phamVi.filter((sp) => hoSoCua(sp, cay)?.id === hs.id);
    for (const tt of hs.thuocTinh) {
      const url = khoaUrl(hs, tt);
      const chon = d[url] ?? [];
      const coDl = cua.filter((sp) => sp.tt?.[tt.khoa]?.length);
      const theoKhoang = tt.khoang.map((k) => coDl.filter((sp) => sp.tt![tt.khoa]!.some((v) => trongKhoangSo(v, k))).length);
      const dat = cua.length >= NGUONG.soToiThieu && cua.length >= phamVi.length * NGUONG.hoSoToiThieu && coDl.length >= cua.length * (tt.phuToiThieu ?? NGUONG.phuToiThieu) && theoKhoang.filter((x) => x > 0).length >= NGUONG.khoangToiThieu;
      if (!dat && !chon.length) continue;
      const tap = dem(url).filter((sp) => hoSoCua(sp, cay)?.id === hs.id);
      out.push({
        url,
        hoSo: hs.id,
        nhanHoSo: hs.nhan,
        nhan: tt.nhan,
        phu: `Có thông số ở ${coDl.length}/${cua.length} sản phẩm`,
        ds: tt.khoang
          .map((k, i) => ({ k, i }))
          .filter(({ k, i }) => theoKhoang[i] > 0 || chon.includes(k.id))
          .map(({ k }) => ({ giaTri: k.id, nhan: k.nhan, so: tap.filter((sp) => (sp.tt?.[tt.khoa] ?? []).some((v) => trongKhoangSo(v, k))).length, chon: chon.includes(k.id) })),
      });
    }
  }
  return out;
}
