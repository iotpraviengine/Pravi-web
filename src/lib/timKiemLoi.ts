/**
 * Lõi tìm kiếm (làm lại 23/11): tách từ, nhận mã model, chấm điểm theo trường. Không gọi Payload — chạy được trong test và script.
 *
 * Vì sao làm lại: bản cũ so "chứa chuỗi" trên chuỗi đã bỏ hết khoảng trắng, nên "H2" khớp "trọng lượng tịnh 2,3kg" (…tinh23kg…),
 * "Hồ Chí Minh 2023" (…minh2023…), và khớp "bắt đầu bằng" nên ra cả H-20V, H-22V, H-2VSD. 51 kết quả cho H2, chỉ 2 đúng.
 *
 * Quy tắc:
 * - Chuẩn hóa: bỏ dấu, đ → d, chữ thường. Từ = dãy chữ/số; "-" và "." nằm giữa hai từ giữ chúng thành một CỤM ("h-20v", "p2.5").
 * - Mã model: cụm có cả chữ và số, ghép bỏ "-" ("H-20V" → h20v, "YR-450B" → yr450b, "CVT10-S" → cvt10s). Trong dữ liệu (539 sản
 *   phẩm, 23/11) mã viết liền (CVT10, VX1000, KU20, H2) hoặc nối bằng "-" (H-20V, DSK-1500V, YR-450B); cách bằng khoảng trắng
 *   gần như chỉ là chữ + số đo ("Beam 230", "LOGO 100W", "MA 2", "Par 64") nên phía dữ liệu KHÔNG ghép qua khoảng trắng.
 *   Phía truy vấn thì có: người gõ "vx 1000", "h 2", "CVT-10" → mã vx1000, h2, cvt10. Dấu "." không ghép (P2.5 ≠ P25).
 * - Mã so NGUYÊN mã, không so đầu mã: H2 ≠ H20 ≠ H-20V ≠ H2S. Chữ thường (≥ 3 chữ cái) được so đầu từ ("novas" → novastar);
 *   số trơn được nối đuôi chữ ("1500" → 1500w), không nối đuôi số.
 * - Điểm (cao → thấp): tên trùng hẳn truy vấn 100; mã trong tên 90; cụm từ liền trong tên 80; đủ mọi từ trong tên 70; đầu từ trong
 *   tên 60; hãng / nhóm 40–50; mô tả ngắn 30; đủ từ khi gộp tên + hãng + nhóm 25; thông số đã đối chiếu 15; nội dung bài 10.
 *   Trong cùng mức, tên càng ít từ thừa càng lên trước ("Novastar VX1000" trước "Novastar VX1000 Pro").
 * - Không còn so "chứa chuỗi" giữa chừng một từ; một ký tự đơn ("h", "2") chỉ khớp đúng một từ.
 */

export function boDau(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();
}

/** Chuỗi so sánh thô: bỏ dấu, chữ thường, mọi ký tự khác chữ/số thành một khoảng trắng. */
export function chuanHoaTim(s: string): string {
  return boDau(s)
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const CO_CHU = /[a-z]/;
const CO_SO = /[0-9]/;
const laMa = (t: string) => CO_CHU.test(t) && CO_SO.test(t);

/** Một trường đã tách: dãy từ theo thứ tự (để so cụm liền) + tập từ + tập mã. */
export type Truong = { tu: string[]; tap: Set<string>; ma: Set<string> };

export function tachTruong(s: string | null | undefined): Truong {
  const tu: string[] = [];
  const ma = new Set<string>();
  const cacCum = boDau(s ?? "").match(/[a-z0-9]+(?:[-.][a-z0-9]+)*/g) ?? [];
  for (const cum of cacCum) {
    const phan = cum.split(/[-.]/);
    tu.push(...phan);
    for (const p of phan) if (laMa(p)) ma.add(p);
    // Ghép qua "-" (không qua "."): H-20V → h20v; "moving-head" (không có số) không phải mã.
    if (cum.includes("-")) {
      for (const k of cum.split(".")) {
        const g = k.replace(/-/g, "");
        if (k.includes("-") && laMa(g)) ma.add(g);
      }
    }
  }
  // Mã + hậu tố rời ("VX1000 Pro", "VC16 Pro", "H-1 Plus") cũng thành một mã viết liền (vx1000pro): người gõ "VX1000Pro" (28/11).
  // Mã có gạch nối ("H-1 Plus") ghép cả cụm trước: h1 + plus → h1plus (Codex rà 28/11).
  for (let i = 0; i + 1 < cacCum.length; i++) {
    if (!HAU_TO.has(cacCum[i + 1])) continue;
    const g = cacCum[i].includes(".") ? cacCum[i].split(/[-.]/).at(-1)! : cacCum[i].replace(/-/g, "");
    if (laMa(g)) ma.add(g + cacCum[i + 1]);
  }
  return { tu, tap: new Set(tu), ma };
}

const HAU_TO = new Set(["pro", "plus", "max", "mini", "ultra", "lite"]);

/** Truy vấn đã tách: từ, mã (nếu có) — "vx 1000", "CVT-10", "h 2" cũng thành mã. */
export type TruyVan = { tu: string[]; ma: string | null; chuoi: string };

export function tachTruyVan(q: string): TruyVan {
  const t = tachTruong(q.slice(0, 100));
  const chuoi = t.tu.join(" ");
  let ma: string | null = null;
  if (t.tu.length === 1 && laMa(t.tu[0])) ma = t.tu[0];
  else if (t.tu.length >= 2 && t.tu.length <= 3 && !/\d\.\d/.test(boDau(q))) {
    // Ghép khi cả truy vấn là một mã viết rời: phần đầu là chữ (≤ 5 ký tự), các phần sau là số, mã hoặc chữ rất ngắn ("vx 1000",
    // "h 2", "dsk 1500 v"). Không ghép khi có từ thường ≥ 3 chữ cái: "đèn beam 230" là ba từ, không phải mã denbeam230 (28/11).
    const g = t.tu.join("");
    const sauLaMa = t.tu.slice(1).every((p) => /^[0-9]+$/.test(p) || laMa(p) || /^[a-z]{1,2}$/.test(p));
    if (laMa(g) && /^[a-z]{1,5}$/.test(t.tu[0]) && sauLaMa && g.length <= 16) ma = g;
  }
  return { tu: t.tu, ma, chuoi };
}

const coCum = (tu: string[], q: string[]) => {
  for (let i = 0; i + q.length <= tu.length; i++) if (q.every((t, j) => tu[i + j] === t)) return true;
  return false;
};

/** Một từ truy vấn có mặt trong trường: đúng từ, hoặc đầu từ cho chữ (≥ 3) / số trơn nối chữ. */
function coTu(f: Truong, t: string, choDau: boolean): boolean {
  if (f.tap.has(t) || f.ma.has(t)) return true;
  if (!choDau) return false;
  if (/^[a-z]{3,}$/.test(t)) {
    for (const w of f.tap) if (w.startsWith(t)) return true;
  } else if (/^[0-9]+$/.test(t)) {
    for (const w of f.tap) if (w.startsWith(t) && /^[a-z]/.test(w.slice(t.length))) return true;
  }
  return false;
}

/**
 * Mức khớp của truy vấn với một trường (0 = không khớp):
 * 5 trùng hẳn, 4,5 mã, 4 cụm liền, 3,5 đủ mọi từ, 3 đủ mọi từ (từ cuối/chữ được so đầu từ).
 */
export function mucKhop(f: Truong, q: TruyVan): number {
  if (!q.tu.length || !f.tu.length) return 0;
  if (f.tu.join(" ") === q.chuoi) return 5;
  if (q.ma && (f.ma.has(q.ma) || f.tap.has(q.ma))) return 4.5;
  if (coCum(f.tu, q.tu)) return 4;
  // Mã không so đầu mã, không so từng phần: "h 2" không khớp "Grand MA 2", "h2" không khớp "H2S".
  if (q.ma) return 0;
  if (q.tu.every((t) => coTu(f, t, false))) return 3.5;
  if (q.tu.every((t) => coTu(f, t, true))) return 3;
  return 0;
}

/**
 * Trường dài (nội dung bài, thông số): chỉ giữ chuỗi từ " a b c " và các mã — đủ để so cụm liền và mã, nhẹ khi đệm (không giữ
 * mảng/tập từ của cả nghìn bài).
 */
export type TruongDai = { chuoi: string; ma: string[] };

export function tachDai(s: string | null | undefined): TruongDai {
  const t = tachTruong(s);
  return { chuoi: t.tu.length ? ` ${t.tu.join(" ")} ` : "", ma: [...t.ma] };
}

/** Trường dài: 4,5 mã, 4 cụm liền; không so từ rải rác. */
export function mucKhopDai(f: TruongDai, q: TruyVan): number {
  if (!f.chuoi || !q.tu.length) return 0;
  if (q.ma && (f.ma.includes(q.ma) || f.chuoi.includes(` ${q.ma} `))) return 4.5;
  return f.chuoi.includes(` ${q.chuoi} `) ? 4 : 0;
}

/** Mục ở dạng đệm được (chuỗi thô + trường dài đã tách). */
export type MucTho = {
  loai: "san-pham" | "bai-viet";
  id: number;
  slug: string;
  tenGoc: string;
  /** Tên (+ mã) sản phẩm, tiêu đề bài. */
  ten: string;
  /** Hãng, nhóm (sản phẩm). */
  phanLoai?: string;
  /** Dòng phụ hiển thị: hãng · nhóm chính (sản phẩm). */
  phu?: string;
  /** Mô tả ngắn / tóm tắt bài (chữ thuần). */
  moTa?: string;
  /** Thông số đã đối chiếu (sản phẩm) hoặc nội dung bài. */
  chiTiet?: TruongDai;
};

export type MucChiMuc = Omit<MucTho, "ten" | "phanLoai" | "moTa"> & { ten: Truong; phanLoai?: Truong; moTa?: Truong; /** Hãng · nhóm nguyên văn (dòng phụ của gợi ý). */ phuGoc?: string };

export const dungMuc = (x: MucTho): MucChiMuc => ({
  ...x,
  ten: tachTruong(x.ten),
  phanLoai: x.phanLoai ? tachTruong(x.phanLoai) : undefined,
  phuGoc: x.phu,
  moTa: x.moTa ? tachTruong(x.moTa) : undefined,
});

const BAC_TEN: Record<number, number> = { 5: 100, 4.5: 90, 4: 80, 3.5: 70, 3: 60 };
const BAC_PHAN_LOAI: Record<number, number> = { 5: 50, 4.5: 48, 4: 45, 3.5: 42, 3: 40 };

/** Điểm của một mục (0 = loại). Mức trên không cộng mức dưới — một mục khớp tên luôn trên mục chỉ khớp hãng/nhóm. */
export function diemMuc(m: MucChiMuc, q: TruyVan): number {
  if (!q.tu.length) return 0;
  const t = mucKhop(m.ten, q);
  if (t) {
    // Tên càng ít từ thừa càng lên trước trong cùng mức (≤ 9 điểm, không vượt mức trên).
    const thua = Math.max(0, m.ten.tu.length - q.tu.length);
    return BAC_TEN[t] - Math.min(9, thua) * 0.5;
  }
  const p = m.phanLoai ? mucKhop(m.phanLoai, q) : 0;
  if (p) return BAC_PHAN_LOAI[p];
  const mt = m.moTa ? mucKhop(m.moTa, q) : 0;
  if (mt >= 4) return 30 + (mt - 4) * 2;
  // Truy vấn nhiều từ chia ra tên + hãng/nhóm ("novastar h2", "khoi 1500w", "den moving head beam").
  if (q.tu.length > 1 && !q.ma) {
    const gop = [m.ten, m.phanLoai].filter(Boolean) as Truong[];
    if (q.tu.every((w) => gop.some((f) => coTu(f, w, w === q.tu[q.tu.length - 1])))) return 25;
  }
  if (mt) return 22;
  // Thông số / nội dung bài: chỉ với truy vấn là mã, có số ≥ 3 ký tự ("1500", "p2.5") hoặc một từ riêng ≥ 4 chữ, và chỉ khi
  // khớp mã/cụm liền. Cụm chung chung ("man hinh led") có trong nội dung gần như mọi bài — 151 bài chỉ khớp ở nội dung; "2" có
  // trong nội dung 667 bài.
  if (!m.chiTiet || !(q.ma || q.chuoi.replace(/ /g, "").length >= 3 && CO_SO.test(q.chuoi) || (q.tu.length === 1 && q.tu[0].length >= 4))) return 0;
  return mucKhopDai(m.chiTiet, q) ? (m.loai === "san-pham" ? 15 : 10) : 0;
}

/**
 * Đồng nghĩa trong tên nhóm/sản phẩm (dữ liệu 23/11): nhóm tên "Máy tạo khói" chứa cả "Máy Phun Khói 1500W" và "Máy Tạo Khói
 * Đứng DJPOWER H-20V" — người gõ "máy phun khói" cần thấy cả hai. Cách viết kia xếp ngay dưới cách viết đúng truy vấn.
 */
const DONG_NGHIA: [string, string][] = [["phun khoi", "tao khoi"]];
function bienThe(q: TruyVan): TruyVan[] {
  const ra: TruyVan[] = [];
  for (const [a, b] of DONG_NGHIA)
    for (const [x, y] of [[a, b], [b, a]]) {
      const c = ` ${q.chuoi} `;
      if (c.includes(` ${x} `)) {
        const chuoi = c.replace(` ${x} `, ` ${y} `).trim();
        ra.push({ tu: chuoi.split(" "), ma: q.ma, chuoi });
      }
    }
  return ra;
}

/** "novastar h2", "boe p1.25": truy vấn = tên hãng/nhóm + mã. Thử tách mã ở từ cuối rồi chấm riêng. */
export function diemCoHang(m: MucChiMuc, q: TruyVan): number {
  if (q.tu.length < 2 || !m.phanLoai) return 0;
  const cuoi = q.tu[q.tu.length - 1];
  if (!laMa(cuoi)) return 0;
  const dau = q.tu.slice(0, -1);
  const qMa: TruyVan = { tu: [cuoi], ma: cuoi, chuoi: cuoi };
  const qDau: TruyVan = { tu: dau, ma: null, chuoi: dau.join(" ") };
  if (mucKhop(m.ten, qMa) && (mucKhop(m.phanLoai, qDau) || mucKhop(m.ten, qDau))) return 85;
  return 0;
}

export function cham(m: MucChiMuc, q: TruyVan): number {
  let d = Math.max(diemMuc(m, q), diemCoHang(m, q));
  for (const b of bienThe(q)) d = Math.max(d, diemMuc(m, b) - 2);
  return d;
}

export type KetQua = { m: MucChiMuc; d: number };
/**
 * Kết quả xếp hạng. `sua`: truy vấn đã chỉnh khi truy vấn gốc không ra sản phẩm nào (bỏ từ thừa, ghép chữ gõ rời, sửa lỗi gõ).
 * `motPhan`: không mục nào khớp đủ mọi từ — đang hiện mục khớp một phần (xếp dưới, trang báo rõ "gần đúng").
 */
export type KetQuaXep = { sanPham: KetQua[]; baiViet: KetQua[]; sua?: string; motPhan?: boolean };

/**
 * Từ không mang nghĩa tìm sản phẩm (02/12, Mạnh: "tìm chưa thông minh" — "giá màn hình led" ra 0 sản phẩm). So trên chữ CÓ DẤU
 * để không bỏ nhầm "bàn" (bàn điều khiển) hay "hãng"; cụm không dấu chỉ nhận cụm hai từ rõ nghĩa.
 */
const TU_THUA_CO_DAU = /(^|\s)(báo giá|giá rẻ|giá bao nhiêu|giá|mua ở đâu|mua|bán|rẻ nhất|rẻ|tốt nhất|loại nào|ở đâu|chính hãng|hà nội|tp hcm)(?=\s|$)/g;
const TU_THUA_KHONG_DAU = /(^|\s)(bao gia|gia re|gia bao nhieu|mua o dau|re nhat|tot nhat|loai nao|o dau|chinh hang)(?=\s|$)/g;
export function boTuThua(q: string): string {
  const t = q.toLowerCase().normalize("NFC").replace(TU_THUA_CO_DAU, " ").replace(TU_THUA_KHONG_DAU, " ").replace(/\s+/g, " ").trim();
  // Không dấu "gia" đứng đầu ("gia man hinh led") cũng là "giá".
  const t2 = t.replace(/^gia\s+/, "");
  return t2 && t2 !== q.toLowerCase().trim() ? t2 : "";
}

/** Khoảng cách sửa chữ (Levenshtein, dừng sớm khi vượt `tran`). */
function khoangCach(a: string, b: string, tran: number): number {
  if (Math.abs(a.length - b.length) > tran) return tran + 1;
  let truoc = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nay = [i];
    let nho = i;
    for (let j = 1; j <= b.length; j++) {
      nay[j] = Math.min(truoc[j] + 1, nay[j - 1] + 1, truoc[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      nho = Math.min(nho, nay[j]);
    }
    if (nho > tran) return tran + 1;
    truoc = nay;
  }
  return truoc[b.length];
}

/** Từ điển chữ trong tên + hãng/nhóm của chỉ mục (đếm số lần), dựng một lần cho mỗi bản chỉ mục. */
const tuDienDem = new WeakMap<MucChiMuc[], Map<string, number>>();
function tuDien(chiMuc: MucChiMuc[]): Map<string, number> {
  let d = tuDienDem.get(chiMuc);
  if (!d) {
    d = new Map();
    for (const m of chiMuc) for (const f of [m.ten, m.phanLoai]) if (f) for (const w of f.tap) if (/^[a-z]{3,}$/.test(w)) d.set(w, (d.get(w) ?? 0) + 1);
    tuDienDem.set(chiMuc, d);
  }
  return d;
}

/** Sửa lỗi gõ: chữ (≥ 4, không số) không có trong từ điển → chữ gần nhất (sai 1 ký tự; từ ≥ 7 chữ cho sai 2). */
function suaLoiGo(chiMuc: MucChiMuc[], tu: string[]): string[] | null {
  const d = tuDien(chiMuc);
  let doi = false;
  const ra = tu.map((w) => {
    if (w.length < 4 || CO_SO.test(w) || d.has(w) || [...d.keys()].some((k) => k.startsWith(w))) return w;
    const tran = w.length >= 7 ? 2 : 1;
    let tot: [string, number, number] | null = null;
    for (const [k, n] of d) {
      const kc = khoangCach(w, k, tran);
      if (kc <= tran && (!tot || kc < tot[1] || (kc === tot[1] && n > tot[2]))) tot = [k, kc, n];
    }
    if (!tot) return w;
    doi = true;
    return tot[0];
  });
  return doi ? ra : null;
}

/** Xếp toàn bộ chỉ mục — tổng và phân trang tính trên TẤT CẢ mục khớp, không chỉ một trang. */
export function xepHang(chiMuc: MucChiMuc[], q: string): KetQuaXep {
  const tv = tachTruyVan(q);
  if (!tv.tu.length) return { sanPham: [], baiViet: [] };
  const chay = (x: TruyVan) => {
    const kq: KetQua[] = [];
    for (const m of chiMuc) {
      const d = cham(m, x);
      if (d > 0) kq.push({ m, d });
    }
    return kq;
  };
  const coSp = (ds: KetQua[]) => ds.some((x) => x.m.loai === "san-pham");
  let ds = chay(tv);
  // Ghép thành mã mà không ra sản phẩm nào: tìm lại theo từng từ (người gõ cách viết khác dữ liệu).
  if (tv.ma && tv.tu.length > 1 && !coSp(ds)) {
    const lai = chay({ ...tv, ma: null });
    if (lai.some((x) => x.m.loai === "san-pham")) ds = lai;
  }
  let sua: string | undefined;
  let motPhan = false;
  // 02/12: truy vấn gốc không ra sản phẩm → thử lần lượt các cách đọc khác, lấy cách đầu tiên ra sản phẩm. Bài khớp truy vấn
  // gốc vẫn giữ nếu cách đọc mới không ra bài.
  if (!coSp(ds)) {
    const thu: string[] = [];
    const bo = boTuThua(q);
    if (bo) thu.push(bo);
    // Ghép hai chữ liền nhau: "pixel hue p10" → "pixelhue p10", "novastar h 2" → "novastar h2".
    for (const goc of [tv.tu, ...(bo ? [tachTruyVan(bo).tu] : [])])
      for (let i = 0; i + 1 < goc.length; i++) thu.push([...goc.slice(0, i), goc[i] + goc[i + 1], ...goc.slice(i + 2)].join(" "));
    for (const goc of [tv.tu, ...(bo ? [tachTruyVan(bo).tu] : [])]) {
      const s2 = suaLoiGo(chiMuc, goc);
      if (s2) thu.push(s2.join(" "));
    }
    for (const t of thu) {
      const x = tachTruyVan(t);
      if (!x.tu.length || x.chuoi === tv.chuoi) continue;
      const lai = chay(x);
      if (coSp(lai)) {
        const baiGoc = ds.filter((y) => y.m.loai === "bai-viet");
        ds = lai.some((y) => y.m.loai === "bai-viet") ? lai : [...lai, ...baiGoc];
        sua = t;
        break;
      }
    }
  }
  // Vẫn không có: khớp một phần — mỗi từ (≥ 3 ký tự hoặc mã) chấm riêng, mục khớp nhiều từ hơn lên trước, điểm hạ dưới 20.
  if (!coSp(ds) && tv.tu.length > 1) {
    const tuRieng = [...new Set(tachTruyVan(boTuThua(q) || q).tu)].filter((w) => w.length >= 3 || laMa(w));
    if (tuRieng.length > 1) {
      const gop = new Map<MucChiMuc, { so: number; d: number }>();
      for (const w of tuRieng)
        for (const k of chay(tachTruyVan(w))) {
          const c = gop.get(k.m) ?? { so: 0, d: 0 };
          gop.set(k.m, { so: c.so + 1, d: Math.max(c.d, k.d) });
        }
      const lai = [...gop].map(([m, c]) => ({ m, d: Math.min(19, c.so * 5 + c.d / 20) }));
      if (coSp(lai)) {
        ds = [...ds, ...lai.filter((x) => !ds.some((y) => y.m === x.m))];
        motPhan = true;
      }
    }
  }
  ds.sort((a, b) => b.d - a.d || a.m.tenGoc.localeCompare(b.m.tenGoc, "vi") || a.m.id - b.m.id);
  return { sanPham: ds.filter((x) => x.m.loai === "san-pham"), baiViet: ds.filter((x) => x.m.loai === "bai-viet"), sua, motPhan: motPhan || undefined };
}

/* ---------- dựng mục từ tài liệu (dùng chung cho chỉ mục thật và script đối chiếu) ---------- */

const tenCua = (x: unknown): string => (x && typeof x === "object" && "ten" in x ? String((x as { ten?: unknown }).ten ?? "") : "");
/** Chữ thuần đủ để tách từ: bỏ thẻ HTML và thực thể (không cần giải mã chính xác — thực thể chỉ là dấu câu). */
const boThe = (html: string | null | undefined) => (html ?? "").replace(/<[^>]*>/g, " ").replace(/&[#a-z0-9]+;/gi, " ");

export type SpTho = {
  id: number;
  ten: string;
  slug: string;
  ma?: string | null;
  thuongHieu?: unknown;
  nhomChinh?: unknown;
  nhom?: unknown[] | null;
  moTaNgan?: string | null;
  thongSo?: { ten?: string | null; giaTri?: string | null; donVi?: string | null; trangThai?: string | null }[] | null;
};
export type BaiTho = { id: number; tieuDe: string; slug: string; tomTat?: string | null; noiDung?: string | null };

export function mucSanPham(x: SpTho): MucTho {
  const hang = tenCua(x.thuongHieu);
  // Thông số: chỉ hàng đã đối chiếu (khách vốn chỉ đọc được các hàng này — lọc thêm để chắc chắn).
  const ts = (x.thongSo ?? []).filter((h) => h.trangThai === "da-doi-chieu").map((h) => `${h.ten ?? ""} ${h.giaTri ?? ""} ${h.donVi ?? ""}`);
  const hangRo = hang === "Chưa rõ hãng" ? "" : hang;
  const phanLoai = [...new Set([hangRo, tenCua(x.nhomChinh), ...(x.nhom ?? []).map(tenCua)].filter(Boolean))].join(" · ");
  return {
    loai: "san-pham",
    id: Number(x.id),
    slug: x.slug,
    tenGoc: x.ten,
    ten: `${x.ten} ${x.ma ?? ""}`.trim(),
    phanLoai,
    phu: [hangRo, tenCua(x.nhomChinh)].filter(Boolean).join(" · ") || undefined,
    moTa: boThe(x.moTaNgan).trim() || undefined,
    chiTiet: ts.length ? tachDai(ts.join(" · ")) : undefined,
  };
}

export function mucBai(x: BaiTho): MucTho {
  return { loai: "bai-viet", id: Number(x.id), slug: x.slug, tenGoc: x.tieuDe, ten: x.tieuDe, moTa: boThe(x.tomTat).trim() || undefined, chiTiet: tachDai(boThe(x.noiDung)) };
}
