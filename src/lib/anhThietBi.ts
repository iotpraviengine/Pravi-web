/**
 * Chọn ảnh thiết bị cho thẻ trang hãng (người dùng 27/11): ưu tiên ảnh chụp thiết bị trên nền sáng, tránh banner cam có chữ;
 * phóng sao cho thiết bị chiếm một tỷ lệ đều nhau trong khung (trọng lượng thị giác tương đương), không cắt, không méo.
 * Phân tích bằng sharp trên tệp WordPress đã nhập (thu nhỏ 96 px), nhớ trong bộ nhớ tiến trình. Không đọc được thì bỏ qua.
 */
import { existsSync } from "node:fs";
import path from "node:path";

import sharp from "sharp";

import { laBannerCam } from "./anhWp";

const GOC = () => path.resolve(/*turbopackIgnore: true*/ process.env.UPLOADS_DIR ?? "du-lieu/uploads");

type PhanTich = { banner: boolean; nenSang: boolean; banVe: boolean; doNet: number; w: number; h: number; khung: { x: number; y: number; w: number; h: number } | null };
const nho = new Map<string, Promise<PhanTich | null>>();

function tepCua(url: string): string | null {
  const m = /^\/wp-content\/uploads\/(.+\.(?:jpe?g|png|webp))$/i.exec(url.split(/[?#]/)[0]);
  if (!m) return null;
  try {
    const f = path.join(/*turbopackIgnore: true*/ GOC(), decodeURIComponent(m[1]));
    return f.startsWith(GOC()) && existsSync(f) ? f : null;
  } catch {
    return null;
  }
}

/** Nền sáng: viền ảnh gần trắng và đều. Khung thiết bị: vùng điểm khác nền (bỏ logo nhỏ ở góc bằng ngưỡng mật độ). */
function phanTich(url: string): Promise<PhanTich | null> {
  let p = nho.get(url);
  if (p) return p;
  p = (async () => {
    const f = tepCua(url);
    if (!f) return null;
    try {
      const meta = await sharp(f).metadata();
      const N = 96;
      const { data, info } = await sharp(f).flatten({ background: "#ffffff" }).resize(N, N, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const sang = (i: number) => (data[i] + data[i + 1] + data[i + 2]) / 3;
      const c = info.channels;
      let tong = 0;
      let dem = 0;
      let lech = 0;
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          if (x > 2 && x < N - 3 && y > 2 && y < N - 3) continue;
          const v = sang((y * N + x) * c);
          tong += v;
          dem++;
          if (v < 225) lech++;
        }
      const nenSang = tong / dem > 236 && lech / dem < 0.12;
      // Ảnh hộp đóng gói: mặt hộp phẳng, ít nét ở vùng giữa ảnh (thiết bị có nhiều cổng, nút, khe). Đo độ chênh sáng giữa
      // các điểm kề nhau ở 50 % giữa ảnh; so tương đối trong thư viện của từng sản phẩm (chonAnhThietBi).
      let net = 0;
      let soNet = 0;
      for (let y = Math.floor(N * 0.25); y < N * 0.75; y++)
        for (let x = Math.floor(N * 0.25); x < N * 0.75; x++) {
          const i = (y * N + x) * c;
          net += Math.abs(sang(i) - sang(i + c)) + Math.abs(sang(i) - sang(i + N * c));
          soNet++;
        }
      const doNet = net / soNet;
      let khung: PhanTich["khung"] = null;
      let banVe = false;
      if (nenSang) {
        // Hàng/cột có ≥ 3 % điểm tối hơn nền là thuộc thiết bị (logo SKV nhỏ ở góc không đủ mật độ).
        const hang = new Array(N).fill(0);
        const cot = new Array(N).fill(0);
        for (let y = 0; y < N; y++)
          for (let x = 0; x < N; x++) {
            const i = (y * N + x) * c;
            const r = data[i], g = data[i + 1], b = data[i + 2];
            // Logo SKV / chữ "SKV Lighting & Effect" ở góc là nét cam-đỏ: bỏ (thiết bị xám, đen, mạch xanh lá không bị bỏ).
            const camLogo = r > g + 15 && r - b > 50;
            if (sang(i) < 228 && !camLogo) {
              hang[y]++;
              cot[x]++;
            }
          }
        const nguong = N * 0.03;
        const ys = hang.map((v, i) => (v >= nguong ? i : -1)).filter((i) => i >= 0);
        const xs = cot.map((v, i) => (v >= nguong ? i : -1)).filter((i) => i >= 0);
        if (ys.length && xs.length) {
          const x0 = xs[0] / N, x1 = (xs[xs.length - 1] + 1) / N, y0 = ys[0] / N, y1 = (ys[ys.length - 1] + 1) / N;
          if (x1 - x0 > 0.08 && y1 - y0 > 0.08) khung = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
        }
        // Bản vẽ kích thước / sơ đồ trên nền trắng: trong khung chỉ có nét mảnh (ít điểm tối) — không phải ảnh thiết bị.
        if (khung) {
          let toi = 0;
          let tongK = 0;
          for (let y = Math.floor(khung.y * N); y < Math.ceil((khung.y + khung.h) * N); y++)
            for (let x = Math.floor(khung.x * N); x < Math.ceil((khung.x + khung.w) * N); x++) {
              tongK++;
              if (sang((y * N + x) * c) < 200) toi++;
            }
          banVe = toi / Math.max(1, tongK) < 0.16;
        }
      }
      return { banner: await laBannerCam(url), nenSang, banVe, doNet, w: meta.width ?? 1, h: meta.height ?? 1, khung };
    } catch {
      return null;
    }
  })();
  nho.set(url, p);
  if (nho.size > 20_000) nho.delete(nho.keys().next().value!);
  return p;
}

export type AnhChon = { url: string; bienDoi?: string; nenSang: boolean; banner: boolean; hop?: boolean; phu?: boolean };

/**
 * Chọn ảnh tốt nhất trong thư viện ảnh của sản phẩm: thiết bị nền sáng > ảnh chụp thiết bị có nền > ảnh hộp carton > banner.
 * `bienDoi`: transform CSS cho <img> phủ kín khung (object-fit: contain, gốc giữa) để vùng thiết bị chiếm `lap` cạnh khung.
 */
export const phanTichAnh = (url: string) => phanTich(url);

export async function chonAnhThietBi(urls: string[], tyLeKhung = 4 / 3, lap = 0.8): Promise<AnhChon | null> {
  if (!urls.length) return null;
  const ds = await Promise.all(urls.slice(0, 8).map(async (url, i) => ({ url, i, pt: await phanTich(url) })));
  // Ảnh chụp có nền: ảnh "phẳng" hơn hẳn các ảnh khác của cùng sản phẩm (độ nét < 60 % ảnh nét nhất) thường là mặt hộp
  // đóng gói — xếp sau ảnh thiết bị. Thứ tự chụp mở hộp của SKV: banner, hộp, rồi mới tới thiết bị.
  const netMax = Math.max(0, ...ds.filter((x) => x.pt && !x.pt.banner && !x.pt.nenSang).map((x) => x.pt!.doNet));
  const laHop = (x: (typeof ds)[number]) => Boolean(x.pt && !x.pt.banner && !x.pt.nenSang && x.pt.doNet < netMax * 0.6);
  const diem = (x: (typeof ds)[number]) => (x.pt ? (x.pt.banner ? 0 : x.pt.banVe ? 0.3 : x.pt.nenSang ? 3 : laHop(x) ? 0.5 : 1) : 0);
  const tot = [...ds].sort((a, b) => diem(b) - diem(a) || a.i - b.i)[0];
  const pt = tot.pt;
  if (!pt) return { url: tot.url, nenSang: false, banner: false };
  let bienDoi: string | undefined;
  if (pt.nenSang && !pt.banVe && pt.khung) {
    const ar = pt.w / pt.h;
    const dw = ar >= tyLeKhung ? 1 : ar / tyLeKhung;
    const dh = ar >= tyLeKhung ? tyLeKhung / ar : 1;
    const bx = (1 - dw) / 2 + pt.khung.x * dw;
    const by = (1 - dh) / 2 + pt.khung.y * dh;
    const bw = pt.khung.w * dw;
    const bh = pt.khung.h * dh;
    const k = Math.max(1, Math.min(lap / bw, lap / bh, 2.6));
    const tx = -k * (bx + bw / 2 - 0.5);
    const ty = -k * (by + bh / 2 - 0.5);
    const f = (v: number) => Number(v.toFixed(4));
    if (k > 1.02 || Math.abs(tx) > 0.01 || Math.abs(ty) > 0.01) bienDoi = `translate(${f(tx * 100)}%, ${f(ty * 100)}%) scale(${f(k)})`;
  }
  // Ảnh chụp có nền (không sáng, không banner): phủ kín khung (cover) để không có dải trắng hai bên; banner giữ contain.
  return { url: tot.url, bienDoi, nenSang: pt.nenSang, banner: pt.banner, hop: laHop(tot), phu: !pt.nenSang && !pt.banner };
}
