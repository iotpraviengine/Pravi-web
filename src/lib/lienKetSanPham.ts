/**
 * Gắn link sản phẩm vào thân bài viết LÚC HIỂN THỊ (Mạnh 12/12: chỗ nào trong bài nhắc tới sản phẩm thì phải có link sang
 * trang sản phẩm đó). Không ghi CSDL: đổi tên/xóa sản phẩm thì link tự theo, gỡ hàm này là bài trở về như cũ.
 *
 * Quy tắc:
 * - Chỉ khớp tên/mã của sản phẩm đang có trong kho (danh sách truyền vào). Không có trang → để nguyên chữ ("PRAVI").
 * - Cách gọi được nhận cho mỗi sản phẩm: tên đầy đủ; "Hãng + mã" (phần tên tính từ tên hãng, bỏ đuôi Indoor/Outdoor/Series,
 *   có thêm bản bỏ khoảng cách điểm ảnh ở cuối); mã đứng riêng chỉ khi mã đủ riêng (VX600 Pro, MCTRL4K, BYH015 Pro P1.5)
 *   — mã ngắn như H2, P10, VC2, U5 phải có tên hãng đi kèm (P10 còn là khoảng cách điểm ảnh).
 * - Một cách gọi trùng cho từ hai sản phẩm trở lên (Cabin/Module Ledman KCII P1.2) → bỏ, không đoán.
 * - Ranh giới chặt: VC2 không khớp VC24, MSD300 không khớp MSD300-1, P1.5 không khớp P1.55. Cách gọi ngắn hơn mà ngay sau là
 *   đuôi biến thể (Pro, Plus, Mini…) hoặc khoảng cách điểm ảnh khác → bỏ qua (NovaStar VX600 Pro mà kho chỉ có VX600).
 * - Mỗi sản phẩm chỉ link lần nhắc đầu tiên ngoài tiêu đề; không link trong tiêu đề (h1–h6), trong link sẵn có, nút, mã.
 *   Bài đã có link tới trang sản phẩm đó → không gắn thêm.
 */

export type SpLienKet = { ten: string; slug: string; hang?: string | null };
export type DaGan = { slug: string; ten: string; chu: string };

type BoKhop = { re: RegExp | null; theoKhoa: Map<string, SpLienKet>; coPitch: Set<string> };

const DUOI_BO = /(?:\s+(?:indoor|outdoor|series|trong nhà|ngoài trời))+$/i;
const PITCH = /^p\d+(?:\.\d+)?$/i;
const KHONG_PHAI_MA = /^(?:p\d+(?:\.\d+)?|\d+(?:\.\d+)?(?:w|k|m|mm|v|a|hz)|\d+x\d+\w*|\d+in\d+|rgbw?|led|cob|smd|hdmi[\d.]*|ip\d+)$/i;
// Đuôi biến thể đứng ngay sau cách gọi ngắn hơn → là sản phẩm khác (hoặc không có trong kho): không link.
const BIEN_THE = /^(?:pro|plus|max|mini|ultra|lite|se|ii|iii|iv|s|n|g|v\d+)$/i;
const CACH = String.raw`(?:\s|&nbsp;|&#160;| |-)`;

const khoa = (s: string) => s.toLowerCase().replace(/&nbsp;|&#160;| /g, " ").replace(/[\s-]+/g, " ").trim();
const thoat = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const coChuVaSo = (t: string) => /\p{L}/u.test(t) && /\d/.test(t);
const laMa = (t: string) => coChuVaSo(t) && !KHONG_PHAI_MA.test(t);

/** Regex của một cách gọi: giữa các chữ cho phép khoảng trắng/&nbsp;/gạch (hoặc viết liền, trừ khi hai bên đều là số). */
function mau(cachGoi: string) {
  const to = cachGoi.split(/[\s-]+/).filter(Boolean);
  return to
    .map((t, i) => {
      const dau = thoat(t);
      if (i === 0) return dau;
      const lienDuoc = !(/\d$/.test(to[i - 1]!) && /^\d/.test(t));
      return `${CACH}${lienDuoc ? "*" : "+"}${dau}`;
    })
    .join("");
}

/** Các cách gọi của một sản phẩm (chưa lọc trùng giữa các sản phẩm). */
export function cachGoiSanPham(sp: SpLienKet): string[] {
  const ten = sp.ten.replace(/\s+/g, " ").trim();
  const ra = new Set<string>();
  const hang = (sp.hang ?? "").trim();
  const reHang = hang && !/chưa rõ/i.test(hang) ? new RegExp(`(?<![\\p{L}\\p{N}])${hang.split(/\s+/).map(thoat).join("\\s*")}(?![\\p{L}\\p{N}])`, "iu") : null;
  const m = reHang?.exec(ten) ?? null;
  // Tên chung chung (không có tên hãng, không có mã: "Màn hình LED COB", "Máy phun khói 1000w") trùng với cách nói thường
  // trong bài → không tự gắn (laTenChung liệt kê để người xem quyết).
  if (!laTenChung(sp)) ra.add(ten);
  {
    if (m) {
      const loi = ten.slice(m.index).split(/\s+[-–|]\s+|\s*\(/)[0]!.replace(DUOI_BO, "").trim();
      const ma = loi.slice(m[0].length).replace(/^[\s-]+/, "").trim();
      if (ma && /\d/.test(ma)) {
        const goc = [loi];
        // Bản bỏ khoảng cách điểm ảnh ở cuối ("BOE BYH015 Pro P1.5" → "BOE BYH015 Pro"), nếu còn lại vẫn có mã.
        const boPitch = loi.replace(/\s+P\d+(?:\.\d+)?$/i, "");
        if (boPitch !== loi && boPitch.slice(m[0].length).split(/[\s-]+/).some(laMa)) goc.push(boPitch);
        for (const g of goc) {
          ra.add(g);
          const rieng = g.slice(m[0].length).replace(/^[\s-]+/, "").trim();
          const to = rieng.split(/\s+/);
          // Mã đứng riêng (không kèm hãng): một chữ thì mã phải dài từ 5 ký tự; nhiều chữ thì có mã dài từ 4 ký tự.
          const du = to.length === 1 ? laMa(to[0]!) && to[0]!.length >= 5 : to.some((t) => laMa(t) && t.replace(/-/g, "").length >= 4);
          if (du) ra.add(rieng);
        }
      }
    }
  }
  return [...ra].filter((x) => x.length >= 3);
}

/** Tên sản phẩm không có tên hãng và không có mã nào: không tự gắn link theo tên này. */
export function laTenChung(sp: SpLienKet): boolean {
  const ten = sp.ten.replace(/\s+/g, " ").trim();
  const hang = (sp.hang ?? "").trim();
  const coHang = Boolean(hang && !/chưa rõ/i.test(hang) && new RegExp(`(?<![\\p{L}\\p{N}])${hang.split(/\s+/).map(thoat).join("\\s*")}(?![\\p{L}\\p{N}])`, "iu").test(ten));
  return !coHang && !ten.split(/\s+/).some(laMa);
}

export function taoBoKhop(ds: SpLienKet[]): BoKhop {
  const nhieu = new Map<string, Set<string>>();
  const mot = new Map<string, SpLienKet>();
  const goc = new Map<string, string>();
  for (const sp of ds) {
    if (!sp.slug || !sp.ten) continue;
    for (const c of cachGoiSanPham(sp)) {
      const k = khoa(c);
      if (!nhieu.has(k)) nhieu.set(k, new Set());
      nhieu.get(k)!.add(sp.slug);
      mot.set(k, sp);
      if (!goc.has(k)) goc.set(k, c);
    }
  }
  const theoKhoa = new Map<string, SpLienKet>();
  const coPitch = new Set<string>();
  for (const [k, slugs] of nhieu) {
    if (slugs.size !== 1) continue;
    theoKhoa.set(k, mot.get(k)!);
    if (k.split(" ").some((t) => PITCH.test(t))) coPitch.add(k);
  }
  const cac = [...theoKhoa.keys()].sort((a, b) => b.length - a.length).map((k) => mau(goc.get(k)!));
  const re = cac.length ? new RegExp(`(?<![\\p{L}\\p{N}_.\\-/&#])(?:${cac.join("|")})(?![\\p{L}\\p{N}_]|[.\\-/][\\p{L}\\p{N}])`, "giu") : null;
  return { re, theoKhoa, coPitch };
}

const THE_BO_QUA = /^(?:a|h[1-6]|script|style|button|code|pre|textarea|select|option|title|svg)$/i;

/** Đuôi lấy slug từ href (đường dẫn nội bộ hoặc link skv.lighting cũ). */
const slugTuHref = (href: string) => {
  try {
    const u = new URL(href, "https://x.invalid");
    return decodeURIComponent(u.pathname).replace(/\/+$/, "").split("/").pop() ?? "";
  } catch {
    return "";
  }
};

export function ganLienKetSanPham(html: string, bo: BoKhop, duongDan: (slug: string) => string): { html: string; da: DaGan[] } {
  const da: DaGan[] = [];
  if (!html || !bo.re) return { html, da };
  const xong = new Set<string>();
  for (const m of html.matchAll(/<a\b[^>]*\shref\s*=\s*["']([^"']+)["']/gi)) {
    const s = slugTuHref(m[1]!);
    if (s) xong.add(s);
  }
  const manh = html.split(/(<[^>]+>)/);
  const ngan: string[] = [];
  for (let i = 0; i < manh.length; i++) {
    const p = manh[i]!;
    if (i % 2 === 1) {
      const t = /^<(\/)?([a-z][a-z0-9]*)\b[^>]*?(\/)?>$/i.exec(p);
      if (t && THE_BO_QUA.test(t[2]!) && !t[3]) {
        if (t[1]) {
          const viTri = ngan.lastIndexOf(t[2]!.toLowerCase());
          if (viTri >= 0) ngan.splice(viTri, 1);
        } else ngan.push(t[2]!.toLowerCase());
      }
      continue;
    }
    if (ngan.length || !p.trim()) continue;
    bo.re.lastIndex = 0;
    manh[i] = p.replace(bo.re, (chu: string, viTri: number, toan: string) => {
      const k = khoa(chu);
      const sp = bo.theoKhoa.get(k);
      if (!sp || xong.has(sp.slug)) return chu;
      const sau = /^(?:\s|&nbsp;|&#160;| |-)+([\p{L}\p{N}.]+)/u.exec(toan.slice(viTri + chu.length))?.[1];
      if (sau && (BIEN_THE.test(sau) || (!bo.coPitch.has(k) && PITCH.test(sau)))) return chu;
      xong.add(sp.slug);
      da.push({ slug: sp.slug, ten: sp.ten, chu });
      return `<a href="${duongDan(sp.slug)}" class="lk-sp" data-lk="san-pham">${chu}</a>`;
    });
  }
  return { html: manh.join(""), da };
}
