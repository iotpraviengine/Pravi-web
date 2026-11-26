/**
 * Ảnh đáp ứng cho ảnh WordPress cũ (T087 — LCP < 2,5 s trên 4G). WordPress đã sinh sẵn các cỡ `ten-WxH.ext` (100, 280, 400,
 * 768…) và plugin WebP sinh `ten.ext.webp` cạnh từng tệp, nằm trong cùng thư mục uploads. Hàm này chỉ ĐỌC những gì có trên
 * đĩa để dựng `srcset` — không tối ưu ảnh lúc chạy (VPS 4 GB, research 9), không đổi URL gốc (hiến pháp I).
 * - Chỉ nhận biến thể cùng tỉ lệ với ảnh gốc (bỏ ảnh cắt vuông 100×100 của ảnh chữ nhật).
 * - Dùng bản .webp khi có; không có thì giữ tệp gốc.
 * - Đọc kích thước ảnh gốc bằng sharp (chỉ đọc phần đầu tệp), nhớ kết quả trong bộ nhớ tiến trình.
 */
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

import sharp from "sharp";

export type AnhDapUng = { src: string; srcSet?: string; width?: number; height?: number };

const GOC = () => path.resolve(/*turbopackIgnore: true*/ process.env.UPLOADS_DIR ?? "du-lieu/uploads");
const TIEN_TO = "/wp-content/uploads/";
const HAN_MS = 10 * 60_000;

const thuMuc = new Map<string, { luc: number; tep: Set<string> }>();
const kichThuoc = new Map<string, Promise<{ w: number; h: number } | null>>();
const ketQua = new Map<string, Promise<AnhDapUng>>();

function dsTep(dir: string): Set<string> {
  const c = thuMuc.get(dir);
  if (c && Date.now() - c.luc < HAN_MS) return c.tep;
  let tep = new Set<string>();
  try {
    tep = new Set(readdirSync(dir));
  } catch {
    /* thư mục không có — trả rỗng */
  }
  thuMuc.set(dir, { luc: Date.now(), tep });
  return tep;
}

function doKich(file: string) {
  let p = kichThuoc.get(file);
  if (!p) {
    p = sharp(file)
      .metadata()
      .then((m) => (m.width && m.height ? { w: m.width, h: m.height } : null))
      .catch(() => null);
    kichThuoc.set(file, p);
  }
  return p;
}

const thoat = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function dung(url: string): Promise<AnhDapUng> {
  const m = /^\/wp-content\/uploads\/(.+)\/([^/]+)\.(jpe?g|png)$/i.exec(url.split(/[?#]/)[0]);
  if (!m) return { src: url };
  let rel: string, ten: string;
  try {
    rel = decodeURIComponent(m[1]);
    ten = decodeURIComponent(m[2]);
  } catch {
    return { src: url };
  }
  const duoi = m[3];
  const dir = path.join(/*turbopackIgnore: true*/ GOC(), rel);
  if (!dir.startsWith(GOC())) return { src: url };
  const tep = dsTep(dir);
  const goc = `${ten}.${duoi}`;
  if (!tep.has(goc)) return { src: url };
  const kich = await doKich(path.join(/*turbopackIgnore: true*/ dir, goc));
  if (!kich) return { src: url };
  const tiLe = kich.w / kich.h;
  const re = new RegExp(`^${thoat(ten)}-(\\d+)x(\\d+)\\.${thoat(duoi)}$`, "i");
  const ung: { w: number; ten: string }[] = [];
  for (const t of tep) {
    const v = re.exec(t);
    if (!v) continue;
    const w = Number(v[1]);
    const h = Number(v[2]);
    if (w >= kich.w || Math.abs(w / h - tiLe) / tiLe > 0.02) continue;
    ung.push({ w, ten: t });
  }
  ung.push({ w: kich.w, ten: goc });
  ung.sort((a, b) => a.w - b.w);
  const base = TIEN_TO + rel.split("/").map(encodeURIComponent).join("/") + "/";
  const urlCua = (t: string) => base + encodeURIComponent(tep.has(`${t}.webp`) ? `${t}.webp` : t);
  // Bỏ các cỡ quá sát nhau (< 15 %) để srcset gọn.
  const gon = ung.filter((x, i) => i === ung.length - 1 || ung[i + 1].w / x.w > 1.15);
  return {
    src: urlCua(gon.find((x) => x.w >= 768)?.ten ?? goc),
    ...(gon.length > 1 ? { srcSet: gon.map((x) => `${urlCua(x.ten)} ${x.w}w`).join(", ") } : {}),
    width: kich.w,
    height: kich.h,
  };
}

/** Thông tin `<img>` đáp ứng cho một URL ảnh (ảnh không phải WordPress cũ, hoặc không có trên đĩa → giữ nguyên). */
export function anhDapUng(url: string): Promise<AnhDapUng> {
  if (!url.startsWith(TIEN_TO) || !existsSync(GOC())) return Promise.resolve({ src: url });
  let p = ketQua.get(url);
  if (!p) {
    p = dung(url);
    ketQua.set(url, p);
    if (ketQua.size > 20_000) ketQua.delete(ketQua.keys().next().value!);
  }
  return p;
}

/**
 * Nhận ảnh "banner" cam của SKV (nền cam, chữ quảng cáo) để đưa ảnh chụp sạch lên đầu thư viện (critique 26/11, P2).
 * Thu ảnh về 64×64, đếm tỷ lệ điểm cam bão hòa (đỏ > 200, xanh lá 60–150, lam < 80): banner ≥ 9%, ảnh chụp ≈ 0%.
 * Không đọc được tệp thì coi là không phải banner. Nhớ kết quả trong bộ nhớ tiến trình.
 */
const banner = new Map<string, Promise<boolean>>();
export function laBannerCam(url: string): Promise<boolean> {
  let p = banner.get(url);
  if (p) return p;
  p = (async () => {
    const m = /^\/wp-content\/uploads\/(.+\.(?:jpe?g|png|webp))$/i.exec(url.split(/[?#]/)[0]);
    if (!m) return false;
    let rel: string;
    try {
      rel = decodeURIComponent(m[1]);
    } catch {
      return false;
    }
    const file = path.join(/*turbopackIgnore: true*/ GOC(), rel);
    if (!file.startsWith(GOC()) || !existsSync(file)) return false;
    try {
      const { data, info } = await sharp(file).resize(64, 64, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      let cam = 0;
      for (let i = 0; i < data.length; i += info.channels) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        if (r > 200 && g > 60 && g < 150 && b < 80) cam++;
      }
      return cam / (info.width * info.height) >= 0.05;
    } catch {
      return false;
    }
  })();
  banner.set(url, p);
  return p;
}
