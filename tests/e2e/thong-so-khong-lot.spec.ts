/**
 * T046 — Thông số chưa đối chiếu không lọt ra ngoài (hiến pháp II).
 * Fixture: CHÍNH các giá trị chưa đối chiếu của từng sản phẩm, lấy từ `thongSo` (trangThai chua-doi-chieu, đọc bằng tài
 * khoản quản trị thử) và từ du-lieu/bao-cao/thong-so-trong-van.csv; bỏ giá trị trùng tên model / hãng / nhóm và giá trị
 * trùng một hàng đã đối chiếu của chính sản phẩm đó.
 * Kiểm: nội dung trang (bỏ đầu trang, chân trang, khối sản phẩm liên quan/thay thế vốn là tên sản phẩm khác), thẻ mô tả
 * SEO, JSON-LD, API công khai REST. Sản phẩm `canDuyetVan` không hiện mô tả ngắn và nội dung.
 * Bộ lọc và tìm kiếm chưa có ở Phase 3 — thêm kiểm khi T0xx (bộ lọc) và tìm kiếm xong.
 * Tài khoản thử đọc từ .env.local (FIXTURE_ADMIN_*), không in ra.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import nextEnv from "@next/env";
import { expect, test } from "@playwright/test";
import { parse } from "node-html-parser";

nextEnv.loadEnvConfig(process.cwd());

const GOC = process.env.E2E_BASE_URL ?? "http://localhost:8080";
const HOTLINE = "0968 240 789";

type Hang = { ten: string; giaTri: string; trangThai: string };
type Sp = { id: number; ten: string; slug: string; canDuyetVan?: boolean; moTaNgan?: string | null; noiDung?: string | null; thongSo?: Hang[]; thuongHieu?: { ten?: string } | number; nhom?: ({ ten?: string } | number)[] };

const chuan = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
const coRanh = (van: string, g: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${g.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^\\p{L}\\p{N}]|$)`, "u").test(van);

async function dangNhap(): Promise<string> {
  const r = await fetch(`${GOC}/api/nguoi-dung/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: process.env.FIXTURE_ADMIN_EMAIL, password: process.env.FIXTURE_ADMIN_PASSWORD }),
  });
  expect(r.status, "đăng nhập tài khoản quản trị thử").toBe(200);
  return ((await r.json()) as { token: string }).token;
}

function docCsvTrongVan(): Map<number, string[]> {
  const kq = new Map<number, string[]>();
  const t = readFileSync(path.resolve("du-lieu/bao-cao/thong-so-trong-van.csv"), "utf8").replace(/^﻿/, "");
  for (const dong of t.split("\n").slice(1)) {
    const o = [...dong.matchAll(/"((?:[^"]|"")*)"/g)].map((m) => m[1].replace(/""/g, '"'));
    if (o.length < 3) continue;
    const id = Number(o[0]);
    kq.set(id, [...(kq.get(id) ?? []), o[2]]);
  }
  return kq;
}

/** Giá trị cấm của một sản phẩm. */
function giaTriCam(sp: Sp & { wpId?: number }, trongVan: Map<number, string[]>): string[] {
  const tenCua = (x: unknown) => (x && typeof x === "object" ? String((x as { ten?: string }).ten ?? "") : "");
  const duocPhep = chuan([sp.ten, tenCua(sp.thuongHieu), ...(sp.nhom ?? []).map(tenCua), HOTLINE].join(" | "));
  // Giá trị nằm trong một hàng đã đối chiếu của chính sản phẩm (vd "60hz" trong "4K×2K@60Hz") là thông tin đã có nguồn.
  const daDoiChieu = chuan((sp.thongSo ?? []).filter((h) => h.trangThai === "da-doi-chieu").map((h) => `${h.ten} ${h.giaTri}`).join(" | "));
  const ung = [...(sp.thongSo ?? []).filter((h) => h.trangThai === "chua-doi-chieu").map((h) => h.giaTri), ...(trongVan.get(sp.wpId ?? -1) ?? [])];
  return [...new Set(ung.map(chuan))].filter((g) => /\d/.test(g) && g.length >= 2 && !/^\d$/.test(g) && !daDoiChieu.includes(g) && !duocPhep.includes(g));
}

/** JSON-LD bỏ đường dẫn (tên tệp ảnh không phải khẳng định thông số), giữ tên, mô tả, thuộc tính. */
const boDuongDan = (o: unknown): unknown =>
  Array.isArray(o) ? o.map(boDuongDan) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).filter(([k]) => !["image", "url", "@id", "item"].includes(k)).map(([k, v]) => [k, boDuongDan(v)])) : o;

/** Mọi chuỗi lá trong JSON (không lấy cú pháp JSON — dấu ngoặc kép đóng chuỗi gây báo nhầm với giá trị như 10"). */
const chuoiLa = (o: unknown): string[] =>
  typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(chuoiLa) : o && typeof o === "object" ? Object.values(o).flatMap(chuoiLa) : [];

/**
 * Phần trang cần kiểm: main (bỏ khối liên quan/thay thế là tên sản phẩm khác, breadcrumb, và danh sách tệp tải về vì
 * tên tệp do hãng đặt), mô tả SEO, JSON-LD.
 */
function phanKiem(html: string) {
  const goc = parse(html);
  const moTa = goc.querySelector('meta[name="description"]')?.getAttribute("content") ?? "";
  const jsonLd = goc.querySelectorAll('script[type="application/ld+json"]').flatMap((s) => chuoiLa(boDuongDan(JSON.parse(s.textContent))));
  const main = goc.querySelector("main");
  for (const el of main?.querySelectorAll('[aria-labelledby="lien-quan"], [aria-labelledby="thay-the"], [aria-labelledby="tai-ve"], nav, script') ?? []) el.remove();
  return { moTa: chuan(moTa), jsonLd: chuan(jsonLd.join(" | ")), noiDung: chuan(main?.textContent ?? "") };
}

test.describe("thông số chưa đối chiếu không lọt", () => {
  test.skip(!process.env.FIXTURE_ADMIN_EMAIL, "Chưa có tài khoản thử trong .env.local");
  test.setTimeout(10 * 60_000);

  test("trang sản phẩm, mô tả SEO, JSON-LD và API công khai", async ({}, testInfo) => {
    test.skip(testInfo.project.name !== "may-tinh", "Kiểm dữ liệu, không phụ thuộc khổ màn hình — chạy một lần");
    const token = await dangNhap();
    const r = await fetch(`${GOC}/api/san-pham?limit=0&depth=1&draft=false`, { headers: { authorization: `JWT ${token}` } });
    const ds = ((await r.json()) as { docs: (Sp & { wpId?: number; _status?: string })[] }).docs.filter((d) => d._status === "published");
    expect(ds.length, "số sản phẩm đã nhập").toBeGreaterThan(500);
    const trongVan = docCsvTrongVan();

    const lot: string[] = [];
    const lotVan: string[] = [];
    let soGiaTri = 0;
    const hangDoi = [...ds];
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        for (let sp = hangDoi.shift(); sp; sp = hangDoi.shift()) {
          const cam = giaTriCam(sp, trongVan);
          soGiaTri += cam.length;
          const res = await fetch(`${GOC}/${sp.slug}/`);
          if (res.status !== 200) {
            lot.push(`${sp.slug}: mã ${res.status}`);
            continue;
          }
          const p = phanKiem(await res.text());
          for (const g of cam) {
            for (const [noi, van] of [["trang", p.noiDung], ["mô tả SEO", p.moTa], ["JSON-LD", p.jsonLd]] as const) {
              if (coRanh(van, g)) lot.push(`${sp.slug} · ${noi}: "${g}"`);
            }
          }
          if (sp.canDuyetVan) {
            // Một đoạn chữ đặc trưng của nội dung không được xuất hiện.
            for (const nguon of [sp.noiDung, sp.moTaNgan]) {
              const doan = chuan(parse(nguon ?? "").textContent).slice(0, 80);
              if (doan.length >= 40 && p.noiDung.includes(doan)) lotVan.push(`${sp.slug}: hiện văn chưa duyệt "${doan.slice(0, 40)}…"`);
            }
          }
        }
      }),
    );
    console.log(`Đã kiểm ${ds.length} trang, ${soGiaTri} giá trị chưa đối chiếu.`);
    expect(soGiaTri, "fixture phải có giá trị để kiểm").toBeGreaterThan(1000);
    expect(lotVan, lotVan.slice(0, 20).join("\n")).toEqual([]);
    expect(lot, lot.slice(0, 40).join("\n")).toEqual([]);

    // API công khai (không đăng nhập): không hàng chưa đối chiếu, không văn chưa duyệt, không HTML gốc.
    const cong = ((await (await fetch(`${GOC}/api/san-pham?limit=0&depth=0`)).json()) as { docs: (Sp & { noiDungGoc?: string })[] }).docs;
    expect(cong.length).toBe(ds.length);
    const loiApi = cong.flatMap((d) => [
      ...(d.thongSo ?? []).filter((h) => h.trangThai !== "da-doi-chieu").map(() => `${d.slug}: API trả hàng chưa đối chiếu`),
      ...(d.canDuyetVan && (d.moTaNgan || d.noiDung) ? [`${d.slug}: API trả văn chưa duyệt`] : []),
      ...("noiDungGoc" in d ? [`${d.slug}: API trả HTML gốc`] : []),
    ]);
    expect([...new Set(loiApi)].slice(0, 20)).toEqual([]);
  });
});
