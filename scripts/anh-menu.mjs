// Tạo ảnh nhỏ cho menu Sản phẩm (public/images/menu/logo, public/images/menu/nhom) từ ảnh gốc. Chạy: node scripts/anh-menu.mjs
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

fs.mkdirSync("public/images/menu/logo", { recursive: true });
fs.mkdirSync("public/images/menu/nhom", { recursive: true });
let truoc = 0, sau = 0;
for (const f of fs.readdirSync("public/trang-chu/logo")) {
  const vao = path.join("public/trang-chu/logo", f), ra = path.join("public/images/menu/logo", f.replace(/\.png$/, ".webp"));
  await sharp(vao).resize({ height: 64, width: 280, fit: "inside", withoutEnlargement: true }).webp({ quality: 90, alphaQuality: 100 }).toFile(ra);
  truoc += fs.statSync(vao).size; sau += fs.statSync(ra).size;
}
const src = fs.readFileSync("src/lib/anhNhom.ts", "utf8");
const ds = [...src.matchAll(/"([a-z0-9-]+)": \{ src: "([^"]+)"/g)].slice(0, 6);
for (const [, slug, s] of ds) {
  const vao = path.join("public", s), ra = path.join("public/images/menu/nhom", slug + ".webp");
  await sharp(vao).resize({ width: 240, height: 180, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(ra);
  truoc += fs.statSync(vao).size; sau += fs.statSync(ra).size;
  const m = await sharp(ra).metadata(); console.log(slug, m.width + "x" + m.height);
}
console.log("tong truoc", Math.round(truoc / 1024), "KB, sau", Math.round(sau / 1024), "KB");
