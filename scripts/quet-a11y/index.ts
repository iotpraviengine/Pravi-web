/**
 * T085 (SC-005): quét a11y toàn site — lấy mọi URL trong /sitemap.xml, chạy axe (WCAG 2.0/2.1/2.2 A + AA) ở 390 và 1440 px;
 * mẫu trang (trang cố định + bản đầu của mỗi loại) thêm 1024 px. Mỗi trang phải: 0 lỗi axe, 0 lỗi console, không tràn ngang.
 * Lưu tiến độ sau mỗi trang để chạy tiếp khi dừng; xuất du-lieu/bao-cao/a11y.csv (một dòng một lỗi) + a11y-tom-tat.json.
 *
 *   npm run quet:a11y -- --thu 100            (100 URL đầu — ước thời gian)
 *   npm run quet:a11y                          (toàn bộ, chạy tiếp từ tiến độ)
 *   npm run quet:a11y -- --lam-lai             (xoá tiến độ, quét lại từ đầu)
 *   npm run quet:a11y -- --chi-loi             (chỉ quét lại các lượt đang có lỗi trong tiến độ — sau khi sửa)
 *   npm run quet:a11y -- --goc http://localhost:3016 --lay-loi-tu https://moi.skv.lighting
 *                                              (quét trên bản đang sửa đúng các lượt còn lỗi ở môi trường kia)
 * Tiến độ lưu riêng theo máy chủ (a11y-tien-do-<host>.json); lượt kiểm lại (--chi-loi/--lay-loi-tu) xuất a11y-kiem-lai.csv.
 *   npm run quet:a11y -- --goc http://localhost:8080 --song-song 3
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { chromium, type Browser } from "playwright";

const arg = (ten: string) => {
  const i = process.argv.indexOf(ten);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const GOC = (arg("--goc") ?? process.env.E2E_BASE_URL ?? "http://localhost:8080").replace(/\/+$/, "");
const THU = arg("--thu") ? Number(arg("--thu")) : undefined;
const SONG_SONG = Number(arg("--song-song") ?? 3);
const RA = path.join(process.cwd(), "du-lieu", "bao-cao");
const tepTienDo = (goc: string) => path.join(RA, `a11y-tien-do-${new URL(goc).host.replace(/[^a-z0-9]+/gi, "-")}.json`);
const TIEN_DO = tepTienDo(GOC);
const LAY_LOI_TU = arg("--lay-loi-tu")?.replace(/\/+$/, "");
const KIEM_LAI = process.argv.includes("--chi-loi") || !!LAY_LOI_TU;
const MAU_TRANG = ["/", "/san-pham/", "/san-pham/?hang=novastar", "/tin-tuc/", "/cong-trinh/", "/tai-nguyen/", "/lien-he/", "/bao-gia/", "/tim-kiem/?q=novastar"];
const THE = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

type Loi = { url: string; rong: number; loai: "axe" | "console" | "tran-ngang" | "tai-trang"; ma: string; muc: string; mieuTa: string; noi: string };
type TienDo = { goc: string; xong: Record<string, Loi[]> };

/** Tiến độ gắn với gốc quét (Codex P8-09): đổi --goc thì quét lại, không dùng kết quả của môi trường khác. */
const docTienDo = (goc = GOC): TienDo => {
  const tep = tepTienDo(goc);
  if (!existsSync(tep) || (goc === GOC && process.argv.includes("--lam-lai"))) return { goc, xong: {} };
  const td = JSON.parse(readFileSync(tep, "utf8")) as Partial<TienDo>;
  return td.goc === goc && td.xong ? (td as TienDo) : { goc, xong: {} };
};

async function layDanhSach(): Promise<string[]> {
  const xml = await (await fetch(`${GOC}/sitemap.xml`)).text();
  const ds = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
    const u = new URL(m[1]);
    return u.pathname + u.search;
  });
  // Mẫu trang cho 1024 px: bản đầu của mỗi loại lấy qua API công khai.
  for (const loai of ["san-pham", "nhom-san-pham", "chuyen-muc", "bai-viet", "trang", "cong-trinh"]) {
    try {
      const r = (await (await fetch(`${GOC}/api/${loai}?limit=10&depth=0&sort=-updatedAt`)).json()) as { docs: { slug?: string }[] };
      for (const d of r.docs) {
        if (!d.slug) continue;
        const u = `/${d.slug}/`;
        if ((await fetch(GOC + u, { redirect: "manual" })).status === 200) {
          MAU_TRANG.push(u);
          break;
        }
      }
    } catch {
      /* bỏ qua loại không đọc được */
    }
  }
  return [...new Set([...MAU_TRANG, ...ds])];
}

async function quetMot(trinh: Browser, duong: string, rong: number): Promise<Loi[]> {
  // reducedMotion (T085, 08/12): khối "nổi lên khi cuộn" (animation-timeline: view()) đang mờ dở ở mép dưới màn hình lúc quét →
  // axe tính tương phản trên độ mờ trung gian. Quét trạng thái cuối (cũng là trạng thái người bật giảm chuyển động thấy).
  const ctx = await trinh.newContext({ viewport: { width: rong, height: rong < 768 ? 844 : 900 }, locale: "vi-VN", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const loi: Loi[] = [];
  const url = GOC + duong;
  page.on("console", (m) => {
    if (m.type() === "error") loi.push({ url: duong, rong, loai: "console", ma: "console-error", muc: "serious", mieuTa: m.text().slice(0, 300), noi: "" });
  });
  page.on("pageerror", (e) => loi.push({ url: duong, rong, loai: "console", ma: "pageerror", muc: "serious", mieuTa: e.message.slice(0, 300), noi: "" }));
  try {
    const r = await page.goto(url, { waitUntil: "load", timeout: 45_000 });
    if (!r || r.status() >= 400) loi.push({ url: duong, rong, loai: "tai-trang", ma: String(r?.status() ?? 0), muc: "critical", mieuTa: "Trang không tải được", noi: "" });
    await page.waitForTimeout(300);
    // Không quét BÊN TRONG iframe (trình phát YouTube là mã của YouTube, không sửa được). exclude(["iframe", "html"]) không chặn được
    // (quét 21/11 vẫn ra lỗi trong .ytm…), nên loại hẳn thẻ iframe khỏi axe và tự kiểm frame-title bên dưới.
    const kq = await new AxeBuilder({ page }).withTags(THE).exclude("iframe").analyze();
    for (const v of kq.violations)
      for (const n of v.nodes) loi.push({ url: duong, rong, loai: "axe", ma: v.id, muc: v.impact ?? "", mieuTa: v.help, noi: n.target.join(" ").slice(0, 200) });
    const iframeKhongTen = await page.evaluate(() =>
      // Bỏ iframe ẩn (như axe): Cloudflare chèn iframe 1×1 visibility:hidden vào mọi trang trên moi — không tới người dùng.
      [...document.querySelectorAll("iframe")]
        .filter((f) => f.checkVisibility({ visibilityProperty: true }) && f.getAttribute("aria-hidden") !== "true")
        .filter((f) => !(f.getAttribute("title") ?? "").trim() && !(f.getAttribute("aria-label") ?? "").trim())
        .map((f) => f.src.slice(0, 120)),
    );
    for (const src of iframeKhongTen) loi.push({ url: duong, rong, loai: "axe", ma: "frame-title", muc: "serious", mieuTa: "Frames must have an accessible name", noi: `iframe[src="${src}"]` });
    const tran = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (tran > 1) loi.push({ url: duong, rong, loai: "tran-ngang", ma: "overflow-x", muc: "serious", mieuTa: `Tràn ngang ${tran}px`, noi: "" });
  } catch (e) {
    loi.push({ url: duong, rong, loai: "tai-trang", ma: "loi", muc: "critical", mieuTa: (e as Error).message.slice(0, 300), noi: "" });
  } finally {
    await ctx.close();
  }
  return loi;
}

const csv = (x: string | number) => `"${String(x).replace(/"/g, '""')}"`;

async function main() {
  mkdirSync(RA, { recursive: true });
  const td = docTienDo();
  let ds = await layDanhSach();
  if (THU) ds = ds.slice(0, THU);
  const viec: [string, number][] = ds.flatMap((u) => [390, 1440, ...(MAU_TRANG.includes(u) ? [1024] : [])].map((r) => [u, r] as [string, number]));
  const nguonLoi = LAY_LOI_TU ? docTienDo(LAY_LOI_TU) : td;
  const conLai = KIEM_LAI
    ? viec.filter(([u, r]) => (nguonLoi.xong[`${r} ${u}`]?.length ?? 0) > 0)
    : viec.filter(([u, r]) => !td.xong[`${r} ${u}`]);
  console.log(`${ds.length} URL, ${viec.length} lượt quét, còn ${conLai.length} (song song ${SONG_SONG}) — gốc ${GOC}`);
  const trinh = await chromium.launch({ channel: "chrome" });
  const batDau = Date.now();
  let i = 0;
  let dem = 0;
  await Promise.all(
    Array.from({ length: SONG_SONG }, async () => {
      while (i < conLai.length) {
        const [u, r] = conLai[i++];
        td.xong[`${r} ${u}`] = await quetMot(trinh, u, r);
        dem++;
        if (dem % 10 === 0 || dem === conLai.length) {
          writeFileSync(TIEN_DO, JSON.stringify(td));
          const giay = (Date.now() - batDau) / 1000;
          console.log(`  ${dem}/${conLai.length} · ${(giay / dem).toFixed(1)} s/lượt · còn ~${Math.round(((conLai.length - dem) * giay) / dem / 60)} phút`);
        }
      }
    }),
  );
  await trinh.close();
  writeFileSync(TIEN_DO, JSON.stringify(td));

  const chon = new Set((KIEM_LAI ? conLai : viec).map(([u, r]) => `${r} ${u}`));
  const tatCa = Object.entries(td.xong)
    .filter(([k]) => chon.has(k))
    .flatMap(([, l]) => l);
  writeFileSync(
    path.join(RA, KIEM_LAI ? "a11y-kiem-lai.csv" : "a11y.csv"),
    "﻿" + ["url,rong,loai,ma,muc,mieu_ta,noi", ...tatCa.map((l) => [l.url, l.rong, l.loai, l.ma, l.muc, l.mieuTa, l.noi].map(csv).join(","))].join("\n"),
  );
  const theoMa: Record<string, number> = {};
  for (const l of tatCa) theoMa[`${l.loai}:${l.ma}`] = (theoMa[`${l.loai}:${l.ma}`] ?? 0) + 1;
  const trangLoi = new Set(tatCa.map((l) => l.url)).size;
  writeFileSync(path.join(RA, KIEM_LAI ? "a11y-kiem-lai-tom-tat.json" : "a11y-tom-tat.json"), JSON.stringify({ luc: new Date().toISOString(), goc: GOC, kiemLai: KIEM_LAI ? conLai.length : undefined, soUrl: ds.length, soLuot: viec.length, soLoi: tatCa.length, trangLoi, theoMa }, null, 2));
  console.log(`Xong: ${tatCa.length} lỗi trên ${trangLoi}/${ds.length} URL.`, theoMa);
  process.exit(tatCa.length ? 1 : 0);
}

await main();
