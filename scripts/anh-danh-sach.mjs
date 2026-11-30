/**
 * Tạo "Ảnh danh sách" cho sản phẩm của một hãng (Mạnh 30/11, mẫu NovaStar): ảnh thiết bị trên nền trắng, cắt sát thiết bị,
 * đặt giữa khung 3:2 (1200×800), thiết bị chiếm tối đa 92 % chiều ngang / 86 % chiều cao. Không phóng ảnh nhỏ quá 1,6 lần
 * (giữ nét), không kéo méo (giữ tỷ lệ).
 *
 * Chọn ảnh nguồn theo đúng thứ tự thư viện ảnh của sản phẩm: bỏ banner (nhiều mảng cam), bỏ ảnh chụp có nền (viền không
 * trắng) và bản vẽ nét mảnh; lấy ảnh nền sáng đầu tiên còn lại. Khung thiết bị = các vùng liền khác nền đủ lớn (bỏ logo /
 * watermark nhỏ ở góc). Không có ảnh nền sáng → ghi "can-chinh-tay", không tạo ảnh.
 *
 * Chạy: node scripts/anh-danh-sach.mjs <slug-hãng> [thư-mục-ra]
 *   Đọc danh sách sản phẩm từ API công khai của moi, ảnh từ du-lieu/uploads (bản sao wp-content/uploads).
 *   Ra: <thư-mục-ra>/<slug>.webp + ket-qua.json (slug, nguồn, trạng thái) + to-xem.jpg (tờ xem nhanh).
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import sharp from "sharp";

const HANG = process.argv[2] ?? "novastar";
const RA = path.resolve(process.argv[3] ?? `src/migrations/du-lieu/anh-danh-sach/${HANG}`);
const GOC = path.resolve(process.env.UPLOADS_DIR ?? "du-lieu/uploads");
const API = "https://moi.skv.lighting/api";
mkdirSync(RA, { recursive: true });

const layJson = async (u) => (await fetch(u)).json();
const th = (await layJson(`${API}/thuong-hieu?where[slug][equals]=${HANG}&limit=1&depth=0`)).docs[0];
if (!th) throw new Error(`Không có hãng ${HANG}`);
const sp = (await layJson(`${API}/san-pham?where[thuongHieu][equals]=${th.id}&limit=300&depth=1&select[slug]=true&select[ten]=true&select[anh]=true&sort=ten`)).docs;

const tepCua = (url) => {
  const m = /^\/wp-content\/uploads\/(.+\.(?:jpe?g|png|webp))$/i.exec(String(url ?? "").split(/[?#]/)[0]);
  if (!m) return null;
  const f = path.join(GOC, decodeURIComponent(m[1]));
  return existsSync(f) ? f : null;
};

const N = 256;
/** Phân tích một ảnh ở 256×256: nền sáng, banner cam, khung thiết bị (tỷ lệ 0..1) sau khi bỏ vùng nhỏ. */
async function phanTich(f) {
  const { data, info } = await sharp(f).flatten({ background: "#ffffff" }).resize(N, N, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const c = info.channels;
  const px = (x, y) => {
    const i = (y * N + x) * c;
    return [data[i], data[i + 1], data[i + 2]];
  };
  let vien = 0, vienSang = 0, cam = 0;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const [r, g, b] = px(x, y);
      if (r > 200 && g > 70 && g < 170 && b < 90) cam++;
      if (x < 4 || y < 4 || x >= N - 4 || y >= N - 4) {
        vien++;
        if ((r + g + b) / 3 > 236 && Math.max(r, g, b) - Math.min(r, g, b) < 18) vienSang++;
      }
    }
  const banner = cam / (N * N) > 0.06;
  const nenSang = vienSang / vien > 0.9;
  if (!nenSang || banner) return { banner, nenSang, khung: null };
  // Mặt nạ: điểm khác nền trắng (tối hơn hoặc có màu), trừ nét cam-đỏ của logo SKV.
  const m = new Uint8Array(N * N);
  const logo = new Uint8Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const [r, g, b] = px(x, y);
      const sang = (r + g + b) / 3;
      const mau = Math.max(r, g, b) - Math.min(r, g, b);
      const camLogo = r > g + 20 && r - b > 45; // logo / chữ SKV cam-đỏ (thiết bị đen, xám, mạch xanh không bị bỏ)
      if (camLogo) logo[y * N + x] = 1;
      if ((sang < 228 || mau > 40) && !camLogo) m[y * N + x] = 1;
    }
  // Vùng liền (8 hướng) sau khi nở 2 điểm để nối các chi tiết của cùng thiết bị.
  const no = new Uint8Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (!m[y * N + x]) continue;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const yy = y + dy, xx = x + dx;
          if (yy >= 0 && yy < N && xx >= 0 && xx < N) no[yy * N + xx] = 1;
        }
    }
  const nhan = new Int32Array(N * N);
  const vung = [];
  for (let s = 0; s < N * N; s++) {
    if (!no[s] || nhan[s]) continue;
    const id = vung.length + 1;
    const q = [s];
    nhan[s] = id;
    let dt = 0, x0 = N, y0 = N, x1 = 0, y1 = 0;
    while (q.length) {
      const k = q.pop();
      const x = k % N, y = (k - x) / N;
      if (m[k]) dt++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const yy = y + dy, xx = x + dx;
          if (yy < 0 || yy >= N || xx < 0 || xx >= N) continue;
          const kk = yy * N + xx;
          if (no[kk] && !nhan[kk]) {
            nhan[kk] = id;
            q.push(kk);
          }
        }
    }
    vung.push({ dt, x0, y0, x1, y1 });
  }
  if (!vung.length) return { banner, nenSang, khung: null };
  const lon = Math.max(...vung.map((v) => v.dt));
  const giuId = new Set(vung.map((v, i) => (v.dt >= lon * 0.12 ? i + 1 : 0)).filter(Boolean));
  const giu = vung.filter((v) => v.dt >= lon * 0.12);
  // Điểm cần tô trắng: logo cam và vùng nhỏ bị bỏ (watermark), trừ khi nằm trong vùng thiết bị được giữ. Nở 2 điểm.
  const xoa = new Uint8Array(N * N);
  for (let k = 0; k < N * N; k++) {
    const trongTb = nhan[k] && giuId.has(nhan[k]);
    if ((logo[k] && !trongTb) || (m[k] && nhan[k] && !giuId.has(nhan[k]))) {
      const x = k % N, y = (k - x) / N;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const yy = y + dy, xx = x + dx;
          if (yy >= 0 && yy < N && xx >= 0 && xx < N && !(nhan[yy * N + xx] && giuId.has(nhan[yy * N + xx]) && m[yy * N + xx])) xoa[yy * N + xx] = 255;
        }
    }
  }
  const x0 = Math.min(...giu.map((v) => v.x0)), y0 = Math.min(...giu.map((v) => v.y0));
  const x1 = Math.max(...giu.map((v) => v.x1)) + 1, y1 = Math.max(...giu.map((v) => v.y1)) + 1;
  const khung = { x: x0 / N, y: y0 / N, w: (x1 - x0) / N, h: (y1 - y0) / N };
  // Bản vẽ / sơ đồ nét mảnh: trong khung rất ít điểm thuộc mặt nạ.
  let trong = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) trong += m[y * N + x];
  const banVe = trong / ((x1 - x0) * (y1 - y0)) < 0.2;
  if (khung.w < 0.1 || khung.h < 0.06) return { banner, nenSang, khung: null };
  return { banner, nenSang, banVe, khung, xoa };
}

// Khung 3:2 (rà 30/11, lượt cuối): thiết bị dạng ngang (1U) bớt khoảng trắng trên dưới so với 4:3.
const W = 1200, H = 800;
async function taoAnh(f, k, ra, xoa) {
  const meta = await sharp(f).metadata();
  const le = 0.02;
  const left = Math.max(0, Math.floor((k.x - le) * meta.width));
  const top = Math.max(0, Math.floor((k.y - le) * meta.height));
  const width = Math.min(meta.width - left, Math.ceil((k.w + 2 * le) * meta.width));
  const height = Math.min(meta.height - top, Math.ceil((k.h + 2 * le) * meta.height));
  const tyLe = Math.min((W * 0.92) / width, (H * 0.86) / height, 1.6);
  const w = Math.round(width * tyLe), h = Math.round(height * tyLe);
  // Tô trắng điểm logo / watermark (mặt nạ 256×256 ánh xạ về toạ độ ảnh gốc), rồi mới thu phóng.
  const { data: px, info: ti } = await sharp(f).flatten({ background: "#ffffff" }).removeAlpha().extract({ left, top, width, height }).raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < height; y++) {
    const gy = Math.min(N - 1, Math.floor(((top + y) / meta.height) * N));
    for (let x = 0; x < width; x++) {
      const gx = Math.min(N - 1, Math.floor(((left + x) / meta.width) * N));
      if (xoa[gy * N + gx]) {
        const i = (y * width + x) * ti.channels;
        px[i] = px[i + 1] = px[i + 2] = 255;
      }
    }
  }
  const tb = await sharp(px, { raw: { width, height, channels: ti.channels } }).resize(w, h, { kernel: "lanczos3" }).png().toBuffer();
  await sharp({ create: { width: W, height: H, channels: 3, background: "#ffffff" } })
    .composite([{ input: tb, left: Math.round((W - w) / 2), top: Math.round((H - h) / 2) }])
    .webp({ quality: 84 })
    .toFile(ra);
  return { tyLe: Number(tyLe.toFixed(2)), nho: tyLe >= 1.6 && (w < W * 0.6 && h < H * 0.6) };
}

const ketQua = [];
for (const s of sp) {
  const urls = (s.anh ?? []).map((a) => (a && typeof a === "object" ? a.url : null)).filter(Boolean).slice(0, 10);
  let xong = null;
  const lyDo = [];
  for (const u of urls) {
    const f = tepCua(u);
    if (!f) {
      lyDo.push(`${path.basename(u)}: không có tệp`);
      continue;
    }
    try {
      const pt = await phanTich(f);
      if (pt.banner) lyDo.push(`${path.basename(u)}: banner`);
      else if (!pt.nenSang) lyDo.push(`${path.basename(u)}: ảnh có nền`);
      else if (!pt.khung || pt.banVe) lyDo.push(`${path.basename(u)}: không tách được thiết bị / bản vẽ`);
      else {
        const t = await taoAnh(f, pt.khung, path.join(RA, `${s.slug}.webp`), pt.xoa);
        xong = { nguon: u, ...t };
        break;
      }
    } catch (e) {
      lyDo.push(`${path.basename(u)}: lỗi ${e.message}`);
    }
  }
  ketQua.push(xong ? { slug: s.slug, ten: s.ten, trangThai: xong.nho ? "anh-nguon-nho" : "da-tao", ...xong } : { slug: s.slug, ten: s.ten, trangThai: "can-chinh-tay", lyDo });
}
writeFileSync(path.join(RA, "ket-qua.json"), JSON.stringify(ketQua, null, 1));

// Tờ xem nhanh: 8 cột, mỗi ô 300×225 + tên.
const daTao = ketQua.filter((k) => k.trangThai !== "can-chinh-tay");
const COT = 8, OW = 300, OH = 250;
const hang = Math.ceil(daTao.length / COT);
const lop = await Promise.all(
  daTao.map(async (k, i) => ({
    input: await sharp(path.join(RA, `${k.slug}.webp`)).resize(OW - 10, 216).toBuffer(),
    left: (i % COT) * OW + 5,
    top: Math.floor(i / COT) * OH + 5,
  })),
);
const chu = daTao.map((k, i) => `<text x="${(i % COT) * OW + 8}" y="${Math.floor(i / COT) * OH + 240}" font-size="15" font-family="Arial">${k.ten.replace(/&/g, "&amp;").replace(/</g, "&lt;").slice(0, 34)}</text>`).join("");
await sharp({ create: { width: COT * OW, height: Math.max(1, hang) * OH, channels: 3, background: "#dddddd" } })
  .composite([...lop, { input: Buffer.from(`<svg width="${COT * OW}" height="${Math.max(1, hang) * OH}">${chu}</svg>`), left: 0, top: 0 }])
  .jpeg({ quality: 80 })
  .toFile(path.join(RA, "..", `${HANG}-to-xem.jpg`));
const dem = (t) => ketQua.filter((k) => k.trangThai === t).length;
console.log(`${HANG}: ${sp.length} sản phẩm — đã tạo ${dem("da-tao")}, ảnh nguồn nhỏ ${dem("anh-nguon-nho")}, cần chỉnh tay ${dem("can-chinh-tay")}`);
