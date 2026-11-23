/**
 * T046 — Thông số chưa đối chiếu không lọt ra ngoài (hiến pháp II). Viết lại sau rà soát Codex P3-11.
 * Fixture: CHÍNH các giá trị chưa đối chiếu của từng sản phẩm — `thongSo` chua-doi-chieu (đọc bằng tài khoản quản trị thử)
 * và du-lieu/bao-cao/thong-so-trong-van.csv (số liệu trong văn và SEO). Bộ kiểm ở tests/ho-tro/kiemLot.ts có unit test
 * fixture dương (tests/unit/kiemLot.test.ts) chứng minh nó bắt được từng kiểu lọt.
 * Bề mặt kiểm: mọi trang sản phẩm (title, meta, JSON-LD, chữ, alt/title/aria-label, bảng thông số khớp đúng, tải về),
 * REST cho khách (depth 0 và 2, chọn trường, lọc theo trường nhạy cảm), GraphQL, Media.
 * Bộ lọc và tìm kiếm chưa có ở Phase 3 — thêm kiểm khi dựng xong.
 * Tài khoản thử đọc từ .env.local (FIXTURE_ADMIN_*), không in ra.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import nextEnv from "@next/env";
import { expect, test } from "@playwright/test";

import { coCum, soLieuTrongVan } from "../../src/lib/phatHienSoLieu";
import { giaTriHienThi } from "../../src/lib/sanPhamCongKhai";
import { giaTriCam, kiemTrang, tachTrang, type HangKiem, type SpKiem } from "../ho-tro/kiemLot";

nextEnv.loadEnvConfig(process.cwd());

const GOC = process.env.E2E_BASE_URL ?? "http://localhost:8080";

type Ten = { ten?: string } | number | null | undefined;
type SpApi = {
  id: number;
  wpId?: number;
  ten: string;
  slug: string;
  _status?: string;
  canDuyetVan?: boolean;
  moTaNgan?: string | null;
  noiDung?: string | null;
  thongSo?: HangKiem[];
  thuongHieu?: Ten;
  nhom?: Ten[];
  catalog?: Ten[];
  seo?: { tieuDe?: string | null; moTa?: string | null } | null;
  noiDungGoc?: string;
};
const tenCua = (x: Ten) => (x && typeof x === "object" ? String(x.ten ?? "") : "");
const coSoNgoaiTen = (s: string | null | undefined, ten: string) => /\d/.test(String(s ?? "").split(ten).join(" "));

async function dangNhap(): Promise<string> {
  const r = await fetch(`${GOC}/api/nguoi-dung/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: process.env.FIXTURE_ADMIN_EMAIL, password: process.env.FIXTURE_ADMIN_PASSWORD }),
  });
  expect(r.status, "đăng nhập tài khoản quản trị thử").toBe(200);
  return ((await r.json()) as { token: string }).token;
}

function docBaoCao(): Map<number, string[]> {
  const kq = new Map<number, string[]>();
  const t = readFileSync(path.resolve("du-lieu/bao-cao/thong-so-trong-van.csv"), "utf8").replace(/^﻿/, "");
  for (const dong of t.split("\n").slice(1)) {
    const o = [...dong.matchAll(/"((?:[^"]|"")*)"/g)].map((m) => m[1].replace(/""/g, '"'));
    if (o.length < 4) continue;
    kq.set(Number(o[0]), [...(kq.get(Number(o[0])) ?? []), o[3]]);
  }
  return kq;
}

const khach = async (duong: string) => {
  const r = await fetch(`${GOC}${duong}`);
  return { ma: r.status, json: (await r.json()) as { docs?: SpApi[]; errors?: unknown } };
};

test.describe("thông số chưa đối chiếu không lọt", () => {
  test.skip(!process.env.FIXTURE_ADMIN_EMAIL, "Chưa có tài khoản thử trong .env.local");
  test.setTimeout(10 * 60_000);
  test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name !== "may-tinh", "Kiểm dữ liệu, không phụ thuộc khổ màn hình — chạy một lần"));

  let ds: SpApi[] = [];
  test.beforeAll(async () => {
    if (!process.env.FIXTURE_ADMIN_EMAIL) return;
    const token = await dangNhap();
    const r = await fetch(`${GOC}/api/san-pham?limit=0&depth=1&draft=false`, { headers: { authorization: `JWT ${token}` } });
    ds = ((await r.json()) as { docs: SpApi[] }).docs.filter((d) => d._status === "published");
  });

  test("mọi trang sản phẩm", async () => {
    expect(ds.length, "số sản phẩm đã nhập").toBeGreaterThan(500);
    const baoCao = docBaoCao();
    const loi: string[] = [];
    let soGiaTri = 0;
    const hangDoi = [...ds];
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        for (let sp = hangDoi.shift(); sp; sp = hangDoi.shift()) {
          const k: SpKiem = {
            ten: sp.ten,
            slug: sp.slug,
            canDuyetVan: sp.canDuyetVan,
            thongSo: sp.thongSo ?? [],
            tenHang: tenCua(sp.thuongHieu),
            tenNhom: (sp.nhom ?? []).map(tenCua),
            tenCatalog: (sp.catalog ?? []).map(tenCua),
            tenNguon: (sp.thongSo ?? [])
              .filter((h) => h.trangThai === "da-doi-chieu")
              .flatMap((h) => {
                const tl = (h as { nguonTaiLieu?: { ten?: string; tenBan?: string } | number }).nguonTaiLieu;
                const url = (h as { nguonUrl?: string }).nguonUrl;
                return [...(tl && typeof tl === "object" ? [tl.ten ?? "", tl.tenBan ?? ""] : []), ...(url ? [new URL(url).hostname] : [])];
              }),
          };
          const cam = giaTriCam(k, baoCao.get(sp.wpId ?? -1) ?? []);
          soGiaTri += cam.length;
          const res = await fetch(`${GOC}/${sp.slug}/`);
          if (res.status !== 200) {
            loi.push(`${sp.slug}: mã ${res.status}`);
            continue;
          }
          // Người dùng 23/11: "cứ đưa dữ liệu sản phẩm từ bên SKV sang, không để trống" → phần chữ cho người đọc (bảng thông số,
          // điểm chính, giới thiệu) được hiện dữ liệu SKV chưa đối chiếu, có dòng ghi nguồn SKV. Phần cho máy (title, mô tả SEO,
          // JSON-LD gồm additionalProperty) vẫn không được mang số liệu chưa đối chiếu.
          // Sản phẩm có hàng đối chiếu: bảng, ô điểm chính và dòng nguồn vẫn phải khớp đúng hàng đối chiếu (không trộn dữ liệu SKV).
          const t = tachTrang(await res.text());
          const coDoiChieu = (sp.thongSo ?? []).some((h) => h.trangThai === "da-doi-chieu");
          loi.push(
            ...kiemTrang(
              k,
              cam,
              {
                ...t,
                chuChinh: "",
                thuocTinh: "",
                coVan: false,
                taiVe: [],
                bangThongSo: coDoiChieu ? t.bangThongSo : [],
                thongSoChinh: coDoiChieu ? t.thongSoChinh : [],
                nguon: coDoiChieu ? t.nguon : "",
              },
              giaTriHienThi,
            ),
          );
        }
      }),
    );
    console.log(`Đã kiểm ${ds.length} trang, ${soGiaTri} giá trị chưa đối chiếu.`);
    expect(soGiaTri, "fixture phải có giá trị để kiểm").toBeGreaterThan(1000);
    expect(loi.slice(0, 40), `${loi.length} lỗi`).toEqual([]);
  });

  test("REST cho khách: depth 0 và 2, chọn trường, lọc trường nhạy cảm", async () => {
    const canDuyet = new Set(ds.filter((d) => d.canDuyetVan).map((d) => d.id));
    const loiDoc = (d: SpApi, noi: string): string[] => [
      ...(d.thongSo ?? []).filter((h) => h.trangThai !== "da-doi-chieu").map(() => `${noi} ${d.slug}: hàng chưa đối chiếu`),
      ...(canDuyet.has(d.id) && (d.moTaNgan || d.noiDung) ? [`${noi} ${d.slug}: văn chưa duyệt`] : []),
      ...("noiDungGoc" in d ? [`${noi} ${d.slug}: HTML gốc`] : []),
      ...(coSoNgoaiTen(d.seo?.tieuDe, d.ten) || coSoNgoaiTen(d.seo?.moTa, d.ten) ? [`${noi} ${d.slug}: SEO có số liệu`] : []),
    ];
    const loi: string[] = [];
    for (const depth of [0, 2]) {
      const { json } = await khach(`/api/san-pham?limit=0&depth=${depth}`);
      expect(json.docs?.length).toBe(ds.length);
      for (const d of json.docs ?? []) {
        loi.push(...loiDoc(d, `depth ${depth}`));
        // Sản phẩm được populate trong quan hệ (liên quan, thay thế) cũng qua cùng phép chiếu.
        for (const lq of [...((d as { lienQuan?: unknown[] }).lienQuan ?? []), (d as { thayThe?: unknown }).thayThe]) {
          if (lq && typeof lq === "object") loi.push(...loiDoc(lq as SpApi, `populate trong ${d.slug}`));
        }
      }
    }
    // Chọn đúng trường văn, bỏ cờ canDuyetVan ra ngoài: văn vẫn phải ẩn.
    const chon = await khach(`/api/san-pham?limit=0&depth=0&select[moTaNgan]=true&select[noiDung]=true&select[thongSo]=true&select[seo]=true`);
    expect(chon.ma).toBe(200);
    expect(chon.json.docs?.length).toBe(ds.length);
    const day0 = new Map(((await khach(`/api/san-pham?limit=0&depth=0`)).json.docs ?? []).map((d) => [d.id, d]));
    for (const d of chon.json.docs ?? []) {
      if (d.moTaNgan || d.noiDung) loi.push(`select ${d.id}: văn hiện khi thiếu cờ`);
      // P3-19: chọn riêng thongSo vẫn nhận đúng tập hàng công khai như khi đọc đủ bản ghi (không thừa, không thiếu).
      if (JSON.stringify(d.thongSo ?? []) !== JSON.stringify(day0.get(d.id)?.thongSo ?? [])) loi.push(`select ${d.id}: thongSo khác bản đọc đủ`);
    }
    // Chiều ngược: sản phẩm được populate trong TaiLieu.sanPham cũng qua cùng phép chiếu.
    const tl = await khach(`/api/tai-lieu?limit=0&depth=1`);
    expect(tl.ma).toBe(200);
    const spTrongTl = ((tl.json.docs ?? []) as unknown as { sanPham?: unknown[] }[]).flatMap((t) => (t.sanPham ?? []).filter((x): x is SpApi => Boolean(x && typeof x === "object")));
    expect(spTrongTl.length, "phải có sản phẩm được populate qua tài liệu").toBeGreaterThan(0);
    for (const d of spTrongTl) loi.push(...loiDoc(d, "populate qua tài liệu"));
    expect([...new Set(loi)].slice(0, 20)).toEqual([]);

    // Lọc/sắp xếp theo trường nhạy cảm bị từ chối — kể cả qua quan hệ (không dò được giá trị qua số kết quả).
    for (const q of [
      "/api/san-pham?limit=1&where[thongSo.giaTri][equals]=5L",
      "/api/san-pham?limit=1&where[moTaNgan][like]=lumen",
      "/api/san-pham?limit=1&where[seo.moTa][like]=W",
      "/api/san-pham?limit=1&where[or][0][noiDung][like]=Hz",
      "/api/san-pham?limit=1&where[and][0][or][0][thongSo.trangThai][equals]=chua-doi-chieu",
      "/api/san-pham?limit=1&sort=thongSo.giaTri",
      "/api/san-pham?limit=1&sort=-seo.tieuDe",
      "/api/tai-lieu?limit=1&where[sanPham.thongSo.giaTri][like]=W",
      "/api/tai-lieu?limit=1&where[sanPham.moTaNgan][like]=Hz",
      "/api/san-pham/count?where[noiDung][like]=Hz",
    ]) {
      const r = await khach(q);
      expect(r.ma, q).toBeGreaterThanOrEqual(400);
    }
  });

  test("nhóm sản phẩm: mô tả/SEO WordPress chưa duyệt không lọt (trang, JSON-LD, API)", async () => {
    const token = await dangNhap();
    type Nhom = { id: number; ten: string; slug: string; moTa?: string | null; canDuyetVan?: boolean; seo?: { tieuDe?: string | null; moTa?: string | null } | null; _status?: string };
    const nhoms = ((await (await fetch(`${GOC}/api/nhom-san-pham?limit=0&depth=0`, { headers: { authorization: `JWT ${token}` } })).json()) as { docs: Nhom[] }).docs.filter(
      (n) => n._status === "published",
    );
    expect(nhoms.length).toBeGreaterThan(50);
    const loi: string[] = [];
    let soGiaTri = 0;
    for (const n of nhoms) {
      if (n.canDuyetVan === false) continue;
      const cam = soLieuTrongVan(`<p>${n.moTa ?? ""}</p><p>${n.seo?.tieuDe ?? ""}</p><p>${n.seo?.moTa ?? ""}</p>`.split(n.ten).join(" ")).map((g) => g.toLowerCase());
      soGiaTri += cam.length;
      if (!cam.length) continue;
      const html = await (await fetch(`${GOC}/${n.slug}/`)).text();
      // JSON-LD: chỉ tên + mô tả của trang (danh sách là tên sản phẩm khác); HTML: bỏ script và khu thẻ sản phẩm.
      const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
        const j = JSON.parse(m[1]) as { "@graph"?: { name?: string; description?: string }[] };
        return (j["@graph"] ?? []).flatMap((x) => [x.name ?? "", x.description ?? ""]);
      });
      const chu = html
        .replace(/<script[\s\S]*?<\/script>/g, " ")
        .replace(/<section[^>]*aria-label="Sản phẩm thuộc[\s\S]*?<\/section>/, " ")
        .replace(/<[^>]+>/g, " ")
        .toLowerCase();
      const meta = (html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "").toLowerCase();
      for (const g of cam) for (const [noi, van] of [["trang", chu], ["meta", meta], ["JSON-LD", ld.join(" | ").toLowerCase()]]) if (coCum(van, g)) loi.push(`${n.slug} · ${noi}: "${g}"`);
    }
    expect(soGiaTri, "fixture nhóm phải có giá trị").toBeGreaterThan(0);
    const api = ((await (await fetch(`${GOC}/api/nhom-san-pham?limit=0&depth=0`)).json()) as { docs: Nhom[] }).docs;
    const chuaDuyet = new Set(nhoms.filter((n) => n.canDuyetVan !== false).map((n) => n.id));
    for (const n of api) {
      if (chuaDuyet.has(n.id) && n.moTa) loi.push(`API nhóm ${n.slug}: mô tả chưa duyệt`);
      if (chuaDuyet.has(n.id) && /\d/.test(`${n.seo?.tieuDe ?? ""} ${n.seo?.moTa ?? ""}`.split(n.ten).join(" "))) loi.push(`API nhóm ${n.slug}: SEO có số liệu`);
    }
    expect((await khach("/api/nhom-san-pham?limit=1&where[moTa][like]=mm")).ma).toBeGreaterThanOrEqual(400);
    expect(loi.slice(0, 20)).toEqual([]);
  });

  test("GraphQL và Media cho khách", async () => {
    const canDuyet = new Set(ds.filter((d) => d.canDuyetVan).map((d) => d.ten));
    const r = await fetch(`${GOC}/api/graphql`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: "{ SanPhams(limit: 0) { docs { ten moTaNgan noiDung thongSo { giaTri trangThai } seo { tieuDe moTa } } } }" }),
    });
    // GraphQL đổi giá trị enum "da-doi-chieu" thành "da_doi_chieu".
    const docs = ((await r.json()) as { data: { SanPhams: { docs: SpApi[] } } }).data.SanPhams.docs.map((d) => ({
      ...d,
      thongSo: (d.thongSo ?? []).map((h) => ({ ...h, trangThai: h.trangThai.replace(/_/g, "-") })),
    }));
    expect(docs.length).toBe(ds.length);
    const loi = docs.flatMap((d) => [
      ...(d.thongSo ?? []).filter((h) => h.trangThai !== "da-doi-chieu").map(() => `${d.ten}: hàng chưa đối chiếu`),
      ...(canDuyet.has(d.ten) && (d.moTaNgan || d.noiDung) ? [`${d.ten}: văn chưa duyệt`] : []),
      ...(coSoNgoaiTen(d.seo?.tieuDe, d.ten) || coSoNgoaiTen(d.seo?.moTa, d.ten) ? [`${d.ten}: SEO có số liệu`] : []),
    ]);
    const gq = await fetch(`${GOC}/api/graphql`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: '{ SanPhams(where: { moTaNgan: { like: "lumen" } }) { totalDocs } }' }),
    });
    const gqJson = (await gq.json()) as { errors?: unknown[] };
    expect(gqJson.errors?.length ?? 0, "GraphQL lọc theo trường nhạy cảm phải bị từ chối").toBeGreaterThan(0);

    // Alt của ảnh sản phẩm: mọi cụm có chữ số phải là mã model trong tên của một sản phẩm (cùng quy tắc altAnToan).
    const cumSo = (s: string) => s.toLowerCase().split(/\s+/).filter((x) => /\d/.test(x));
    const tenSo = ds.map((d) => new Set(cumSo(d.ten)));
    // Phạm vi: ảnh mà SẢN PHẨM dùng (hiến pháp II chỉ áp cho thông số sản phẩm). Ảnh bài viết / công trình (Phase 5) lấy alt
    // theo tiêu đề bài, không thuộc phạm vi này.
    const anhSp = new Set(
      ((await (await fetch(`${GOC}/api/san-pham?limit=0&depth=0&select[anh]=true`)).json()) as { docs: { anh?: (number | { id: number })[] }[] }).docs.flatMap((d) =>
        (d.anh ?? []).map((a) => (typeof a === "object" ? a.id : a)),
      ),
    );
    expect(anhSp.size, "có ảnh sản phẩm để kiểm").toBeGreaterThan(100);
    const media = ((await (await fetch(`${GOC}/api/media?limit=0&depth=0`)).json()) as { docs: { id: number; alt?: string; duongDanCu?: string }[] }).docs;
    for (const m of media) {
      if (!anhSp.has(m.id) || !m.alt || /\.pdf$/i.test(m.duongDanCu ?? "")) continue;
      const c = cumSo(m.alt);
      if (c.length && !tenSo.some((s) => c.every((x) => s.has(x)))) loi.push(`media ${m.duongDanCu}: alt "${m.alt}"`);
    }
    expect(loi.slice(0, 20)).toEqual([]);
  });
});
