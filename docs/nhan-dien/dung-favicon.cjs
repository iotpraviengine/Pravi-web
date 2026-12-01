// Dựng favicon từ vector gốc public/images/brand/skv-logo-cam.svg: thêm elip trắng bên trong, ngoài elip trong suốt.
// Chạy từ gốc repo: node docs/nhan-dien/dung-favicon.cjs <thư-mục-ra>  → icon.svg, icon.png (512), apple-icon.png (180, nền trắng vì iOS tô đen chỗ trong suốt), f16/f32/f48.png để ghép favicon.ico.
// Bản 16/32/48 làm dày viền elip lên ~1 điểm ảnh (vẽ vào trong, không đổi khung) để viền không mất khi thu nhỏ. Bản cũ ở docs/nhan-dien/favicon-cu/.
const fs = require("fs"), path = require("path");
const sharp = require(path.resolve("node_modules/sharp"));
const out = process.argv[2];
const src = fs.readFileSync("public/images/brand/skv-logo-cam.svg", "utf8");
const d = src.match(/ d="([^"]+)"/)[1];
const W = 1471, H = 909; // khung logo gốc (0..1471 x 0..909)
function svg(padRatio, bg, px, ringPx) {
  const side = W / (1 - 2 * padRatio); // logo rộng = canvas trừ 2 lề
  const x0 = -(side - W) / 2, y0 = -(side - H) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${side} ${side}"${px ? ` width="${px}" height="${px}"` : ""}>` +
    (bg ? `<rect x="${x0}" y="${y0}" width="${side}" height="${side}" fill="${bg}"/>` : "") +
    `<ellipse cx="735.5" cy="454.5" rx="722" ry="441" fill="#FFFFFF"/>` +
    (ringPx ? (() => { const sw = ringPx * side / px * 8; return `<ellipse cx="735.5" cy="454.5" rx="${735.5 - sw / 2}" ry="${454.5 - sw / 2}" fill="none" stroke="#E85A0A" stroke-width="${sw}"/>`; })() : "") +
    `<path fill="#E85A0A" d="${d}"/></svg>`;
}
fs.writeFileSync(path.join(out, "icon.svg"), svg(0.03));
async function png(size, pad, bg, file, ringPx) {
  await sharp(Buffer.from(svg(pad, bg, size * 8, ringPx))).resize(size, size).png().toFile(path.join(out, file));
}
(async () => {
  await png(512, 0.03, null, "icon.png");
  await png(180, 0.08, "#FFFFFF", "apple-icon.png");
  for (const s of [16, 32, 48]) await png(s, s === 16 ? 0.02 : 0.03, null, `f${s}.png`, { 16: 0.85, 32: 1.1, 48: 1.2 }[s]);
  console.log("ok");
})();
