/**
 * Bài kiểm hồi quy cho rà soát Codex Phase 3 (docs/ra-soat-code-codex-p3.md). P3-01/02/03/08/11 nằm trong
 * thong-so-khong-lot.spec.ts; P3-06 trong quét URL `--pham-vi san-pham`. Tài khoản thử đọc từ .env.local, không in ra.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import nextEnv from "@next/env";
import { expect, test } from "@playwright/test";

nextEnv.loadEnvConfig(process.cwd());

const GOC = process.env.E2E_BASE_URL ?? "http://localhost:8080";
const duoi = Date.now().toString(36);

async function dangNhap(email?: string, password?: string) {
  const r = await fetch(`${GOC}/api/nguoi-dung/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
  return (await r.json()).token as string;
}
const api = (token?: string) => async (method: string, p: string, body?: unknown) => {
  const r = await fetch(`${GOC}/api${p}`, {
    method,
    headers: { "content-type": "application/json", ...(token ? { Authorization: `JWT ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  // JSON của REST trong test: đọc trường tùy ý, không gõ kiểu cho từng bộ sưu tập.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { status: r.status, json: (await r.json().catch(() => null)) as Record<string, any> };
};

test.describe("rà soát Codex Phase 3", () => {
  test.skip(!process.env.FIXTURE_ADMIN_EMAIL, "Chưa có tài khoản thử trong .env.local");
  test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name !== "may-tinh", "Kiểm dữ liệu — chạy một lần"));

  let qt: ReturnType<typeof api>;
  let token = "";
  let novastar: number, hangKhac: number, nhom: number;
  test.beforeAll(async () => {
    if (!process.env.FIXTURE_ADMIN_EMAIL) return;
    token = await dangNhap(process.env.FIXTURE_ADMIN_EMAIL, process.env.FIXTURE_ADMIN_PASSWORD);
    qt = api(token);
    novastar = (await qt("GET", "/thuong-hieu?where[slug][equals]=novastar&limit=1")).json.docs[0].id;
    hangKhac = (await qt("GET", "/thuong-hieu?where[slug][equals]=pixelhue&limit=1")).json.docs[0].id;
    nhom = (await qt("GET", "/nhom-san-pham?limit=1")).json.docs[0].id;
  });

  test("P3-04: HTML lưu từ CMS được làm sạch; văn có số liệu tự bật cờ chờ duyệt", async () => {
    const r = await qt("POST", "/san-pham", {
      ten: `Thử P3-04 ${duoi}`,
      slug: `thu-p3-04-${duoi}`,
      thuongHieu: novastar,
      nhom: [nhom],
      moTaNgan: '<p onclick="x()">Bộ xử lý <img src="/a.jpg" onerror="alert(1)"> công suất 60 W</p><script>alert(1)</script>',
      _status: "draft",
    });
    expect(r.status, JSON.stringify(r.json)).toBe(201);
    const doc = r.json.doc;
    expect(doc.moTaNgan).not.toMatch(/onclick|onerror|<script/);
    expect(doc.canDuyetVan).toBe(true);
    // Tạo mới gửi cờ tắt (giao diện quản trị luôn gửi giá trị mặc định false — bài đo Fable V2) mà văn còn số liệu → không
    // từ chối, nhưng hệ thống tự bật cờ: văn vẫn ẩn với khách.
    const taoSai = await qt("POST", "/san-pham", { ten: `Thử P3-04b ${duoi}`, slug: `thu-p3-04b-${duoi}`, thuongHieu: novastar, nhom: [nhom], moTaNgan: "<p>60 W</p>", canDuyetVan: false, _status: "draft" });
    expect(taoSai.status, JSON.stringify(taoSai.json)).toBe(201);
    expect(taoSai.json.doc.canDuyetVan).toBe(true);
    expect((await qt("PATCH", `/san-pham/${taoSai.json.doc.id}`, { deletedAt: new Date().toISOString() })).status).toBe(200);
    // Không duyệt được văn còn số liệu (lượt 2) — kể cả gửi văn mới cùng lúc bỏ cờ.
    const duyetSai = await qt("PATCH", `/san-pham/${doc.id}?draft=true`, { moTaNgan: "<p>Bộ xử lý công suất 60 W</p>", canDuyetVan: false });
    expect(duyetSai.status).toBe(400);
    // Văn sạch số liệu thì duyệt được.
    const duyet = await qt("PATCH", `/san-pham/${doc.id}?draft=true`, { moTaNgan: "<p>Bộ xử lý cho hội trường.</p>", canDuyetVan: false });
    expect(duyet.status, JSON.stringify(duyet.json)).toBe(200);
    expect(duyet.json.doc.canDuyetVan).toBe(false);
    // SEO cũ có số liệu cũng chặn duyệt.
    expect((await qt("PATCH", `/san-pham/${doc.id}?draft=true`, { seo: { moTa: "Chịu nhiệt -10°C" }, canDuyetVan: false })).status).toBe(400);
    expect((await qt("PATCH", `/san-pham/${doc.id}`, { deletedAt: new Date().toISOString() })).status).toBe(200);
  });

  test("P3-05: không đổi hãng / đưa vào thùng rác tài liệu đang làm nguồn; không xóa vĩnh viễn", async () => {
    // Tài liệu không truy nguyên được (không tệp, không đường dẫn hãng) không làm nguồn được.
    const tlRong = await qt("POST", "/tai-lieu", { ten: `Datasheet rỗng ${duoi}`, loai: "datasheet", hang: novastar });
    const spRong = await qt("POST", "/san-pham", {
      ten: `Thử P3-05 rỗng ${duoi}`,
      slug: `thu-p3-05-rong-${duoi}`,
      thuongHieu: novastar,
      nhom: [nhom],
      thongSo: [{ ten: "Chiều cao", giaTri: "2U", trangThai: "da-doi-chieu", nguonTaiLieu: tlRong.json.doc.id }],
      _status: "draft",
    });
    expect(spRong.status).toBe(400);
    // urlHang không phải URL https → không truy nguyên được (lượt 3).
    const tlSai = await qt("POST", "/tai-lieu", { ten: `Datasheet url sai ${duoi}`, loai: "datasheet", hang: novastar, urlHang: "not-a-url" });
    const spSai = await qt("POST", "/san-pham", {
      ten: `Thử P3-05 url ${duoi}`,
      slug: `thu-p3-05-url-${duoi}`,
      thuongHieu: novastar,
      nhom: [nhom],
      thongSo: [{ ten: "Chiều cao", giaTri: "2U", trangThai: "da-doi-chieu", nguonTaiLieu: tlSai.json.doc.id }],
      _status: "draft",
    });
    expect(spSai.status).toBe(400);
    // Hai loại nguồn cùng lúc bị từ chối.
    const tl = await qt("POST", "/tai-lieu", { ten: `Datasheet thử ${duoi}`, loai: "datasheet", hang: novastar, urlHang: "https://www.novastar.tech/thu.pdf", tenBan: "V1" });
    const haiNguon = await qt("POST", "/san-pham", {
      ten: `Thử P3-16 ${duoi}`,
      slug: `thu-p3-16-${duoi}`,
      thuongHieu: novastar,
      nhom: [nhom],
      thongSo: [{ ten: "Chiều cao", giaTri: "2U", trangThai: "da-doi-chieu", nguonTaiLieu: tl.json.doc.id, nguonUrl: "rác" }],
      _status: "draft",
    });
    expect(haiNguon.status).toBe(400);
    expect(tl.status).toBe(201);
    const idTl = tl.json.doc.id;
    const sp = await qt("POST", "/san-pham", {
      ten: `Thử P3-05 ${duoi}`,
      slug: `thu-p3-05-${duoi}`,
      thuongHieu: novastar,
      nhom: [nhom],
      thongSo: [{ ten: "Chiều cao", giaTri: "2U", trangThai: "da-doi-chieu", nguonTaiLieu: idTl }],
      _status: "draft",
    });
    expect(sp.status, JSON.stringify(sp.json)).toBe(201);
    expect((await qt("PATCH", `/tai-lieu/${idTl}`, { hang: hangKhac })).status).toBe(400);
    expect((await qt("PATCH", `/tai-lieu/${idTl}`, { urlHang: "https://www.novastar.tech/khac.pdf" })).status).toBe(400);
    expect((await qt("PATCH", `/tai-lieu/${idTl}`, { tenBan: "V2" })).status).toBe(400);
    expect((await qt("PATCH", `/tai-lieu/${idTl}`, { loai: "khac" })).status).toBeGreaterThanOrEqual(400);
    expect((await qt("PATCH", `/tai-lieu/${idTl}`, { deletedAt: new Date().toISOString() })).status).toBe(400);
    expect((await qt("DELETE", `/tai-lieu/${idTl}`)).status).toBe(403);
    // Hãng còn sản phẩm thì không vào thùng rác được.
    expect((await qt("PATCH", `/thuong-hieu/${novastar}`, { deletedAt: new Date().toISOString() })).status).toBe(400);
    // Dọn: bỏ đối chiếu rồi mới đưa tài liệu vào thùng rác được.
    expect((await qt("PATCH", `/san-pham/${sp.json.doc.id}`, { thongSo: [], deletedAt: new Date().toISOString() })).status).toBe(200);
  });

  test("P3-12: trang sản phẩm đọc được khi tắt JavaScript", async ({ browser }) => {
    const html = await (await fetch(`${GOC}/novastar-h5/`)).text();
    expect(html).not.toMatch(/<div hidden id="S:/);
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto("/novastar-h5/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('[aria-labelledby="thong-so"] table').first()).toBeVisible();
    // FR-018: nút chính là "Nhận báo giá" (→ /bao-gia/?sp=), gọi hotline ngay cạnh.
    await expect(page.locator("main").getByRole("link", { name: "Nhận báo giá" })).toHaveAttribute("href", "/bao-gia/?sp=novastar-h5");
    await expect(page.locator('main a[href^="tel:"]').first()).toBeVisible(); // bố cục Luxwave: dòng "Hotline <số>"
    await ctx.close();
  });

  test("P3-05: tệp PDF đang là căn cứ của tài liệu nguồn không vào thùng rác được", async () => {
    const h5 = (await qt("GET", "/san-pham?where[slug][equals]=novastar-h5&depth=0&limit=1")).json.docs[0];
    const idTl = h5.thongSo.find((h: { trangThai: string }) => h.trangThai === "da-doi-chieu").nguonTaiLieu;
    // Gắn tạm một Media vào tài liệu nguồn là đổi `file` → bị chặn (tài liệu đang làm nguồn).
    const m = (await qt("GET", "/media?where[mimeType][equals]=application/pdf&limit=1&depth=0")).json.docs[0];
    expect((await qt("PATCH", `/tai-lieu/${idTl}`, { file: m.id })).status).toBe(400);
  });

  test("P3-21/22: tệp PDF làm căn cứ không thay, gỡ, xóa được; checksum không ghi qua API; urlHang ngoài tên miền hãng bị từ chối", async () => {
    // Media PDF đã nhập (có tệp thật trong du-lieu/uploads).
    const m = (await qt("GET", "/media?where[mimeType][equals]=application/pdf&where[duongDanCu][like]=VC-Series&limit=1&depth=0")).json.docs[0];
    const tep = path.resolve("du-lieu/uploads", decodeURIComponent(m.duongDanCu.replace("/wp-content/uploads/", "")));
    const bam = () => createHash("sha256").update(readFileSync(tep)).digest("hex");
    const truoc = bam();
    const tl = await qt("POST", "/tai-lieu", { ten: `Căn cứ thử ${duoi}`, loai: "datasheet", hang: novastar, file: m.id, urlHang: "https://www.novastar.tech/thu.pdf" });
    expect(tl.status).toBe(201);
    const sp = await qt("POST", "/san-pham", {
      ten: `Thử P3-21 ${duoi}`,
      slug: `thu-p3-21-${duoi}`,
      thuongHieu: novastar,
      nhom: [nhom],
      thongSo: [{ ten: "Chiều cao", giaTri: "2U", trangThai: "da-doi-chieu", nguonTaiLieu: tl.json.doc.id }],
      _status: "draft",
    });
    expect(sp.status, JSON.stringify(sp.json)).toBe(201);
    // Thay tệp (upload thật) bị từ chối TRƯỚC khi ghi đĩa — byte không đổi.
    const fd = new FormData();
    fd.append("file", new Blob([Buffer.from("%PDF-1.4 thay the")], { type: "application/pdf" }), "thay.pdf");
    const thay = await fetch(`${GOC}/api/media/${m.id}`, { method: "PATCH", headers: { Authorization: `JWT ${token}` }, body: fd });
    expect(thay.status).toBe(400);
    expect(bam()).toBe(truoc);
    expect((await qt("PATCH", `/media/${m.id}`, { deletedAt: new Date().toISOString() })).status).toBe(400);
    expect((await qt("DELETE", `/media/${m.id}`)).status).toBe(400);
    expect(bam()).toBe(truoc);
    // Checksum: ghi qua API bị bỏ qua.
    await qt("PATCH", `/tai-lieu/${tl.json.doc.id}`, { checksum: "gia-mao" });
    expect((await qt("GET", `/tai-lieu/${tl.json.doc.id}?depth=0`)).json.checksum ?? null).not.toBe("gia-mao");
    // urlHang https nhưng ngoài tên miền hãng → không truy nguyên được.
    const tlNgoai = await qt("POST", "/tai-lieu", { ten: `Ngoài hãng ${duoi}`, loai: "datasheet", hang: novastar, urlHang: "https://example.com/document.pdf" });
    const spNgoai = await qt("POST", "/san-pham", {
      ten: `Thử P3-22 ${duoi}`,
      slug: `thu-p3-22-${duoi}`,
      thuongHieu: novastar,
      nhom: [nhom],
      thongSo: [{ ten: "Chiều cao", giaTri: "2U", trangThai: "da-doi-chieu", nguonTaiLieu: tlNgoai.json.doc.id }],
      _status: "draft",
    });
    expect(spNgoai.status).toBe(400);
    // Dọn: bỏ đối chiếu rồi đưa sản phẩm thử vào thùng rác.
    expect((await qt("PATCH", `/san-pham/${sp.json.doc.id}`, { thongSo: [], deletedAt: new Date().toISOString() })).status).toBe(200);
    // Tài liệu thử cũng vào thùng rác — không được hiện công khai ở /tai-nguyen/ (Fable S-07).
    for (const id of [tl.json.doc.id, tlNgoai.json.doc.id]) expect((await qt("PATCH", `/tai-lieu/${id}`, { deletedAt: new Date().toISOString() })).status, `tài liệu thử ${id}`).toBe(200);
  });

  test("P3-25: bỏ tên miền hãng mà tài liệu nguồn (chỉ có URL) dựa vào → 400; bỏ tên miền không dùng → được", async () => {
    const hang = await qt("POST", "/thuong-hieu", { ten: `Hãng thử ${duoi}`, slug: `hang-thu-${duoi}`, tenMienHang: [{ tenMien: `thu-${duoi}.example` }, { tenMien: `khong-dung-${duoi}.example` }] });
    expect(hang.status, JSON.stringify(hang.json)).toBe(201);
    const idHang = hang.json.doc.id;
    const tl = await qt("POST", "/tai-lieu", { ten: `TL URL ${duoi}`, loai: "datasheet", hang: idHang, urlHang: `https://docs.thu-${duoi}.example/a.pdf` });
    const sp = await qt("POST", "/san-pham", {
      ten: `Thử P3-25 ${duoi}`,
      slug: `thu-p3-25-${duoi}`,
      thuongHieu: idHang,
      nhom: [nhom],
      thongSo: [{ ten: "Chiều cao", giaTri: "2U", trangThai: "da-doi-chieu", nguonTaiLieu: tl.json.doc.id }],
      _status: "draft",
    });
    expect(sp.status, JSON.stringify(sp.json)).toBe(201);
    expect((await qt("PATCH", `/thuong-hieu/${idHang}`, { tenMienHang: [{ tenMien: `khong-dung-${duoi}.example` }] })).status).toBe(400);
    expect((await qt("PATCH", `/thuong-hieu/${idHang}`, { tenMienHang: [{ tenMien: `thu-${duoi}.example` }] })).status).toBe(200);
    expect((await qt("PATCH", `/san-pham/${sp.json.doc.id}`, { thongSo: [], deletedAt: new Date().toISOString() })).status).toBe(200);
  });

  test("P3-19: khách chọn riêng thongSo vẫn nhận đủ hàng hợp lệ", async () => {
    const r = await fetch(`${GOC}/api/san-pham?where[slug][equals]=novastar-h5&limit=1&depth=0`);
    const day = (await r.json()).docs[0];
    const chon = await (await fetch(`${GOC}/api/san-pham/${day.id}?depth=0&select[thongSo]=true`)).json();
    expect(day.thongSo.length).toBeGreaterThan(20);
    expect(chon.thongSo.length).toBe(day.thongSo.length);
  });

  test("P3-20: không 301 tới trang phân trang 404 (biến thể và alias)", async () => {
    for (const u of ["/PHU-KIEN-MAN-LED?trang=99", "/phu-kien-man-led?trang=99", "/danh-muc-san-pham/den-san-khau/den-skylight/?trang=99"]) {
      expect((await fetch(`${GOC}${u}`, { redirect: "manual" })).status, u).toBe(404);
    }
    const hopLe = await fetch(`${GOC}/PHU-KIEN-MAN-LED?trang=2`, { redirect: "manual" });
    expect(hopLe.status).toBe(301);
    expect(hopLe.headers.get("location")).toMatch(/\/phu-kien-man-led\/\?trang=2$/);
  });

  test("P3-14: ?trang sai dạng hoặc vượt số trang trả 404", async () => {
    for (const q of ["?trang=99", "?trang=0", "?trang=abc", "?trang=1e3", "?trang=9999999999", "?trang=2&trang=3", "?trang=-1"]) {
      expect((await fetch(`${GOC}/phu-kien-man-led/${q}`)).status, q).toBe(404);
    }
    // Trang cuối đọc từ chính trang ("trang 1/N") — số trang đổi khi nhóm lọc theo nhóm chính (FR-018, Fable S-04).
    const html = await (await fetch(`${GOC}/phu-kien-man-led/`)).text();
    const cuoi = Number(html.match(/trang 1\/(\d+)/)?.[1] ?? 1);
    expect(cuoi).toBeGreaterThan(1);
    expect((await fetch(`${GOC}/phu-kien-man-led/?trang=${cuoi}`)).status).toBe(200);
    expect((await fetch(`${GOC}/phu-kien-man-led/?trang=${cuoi + 1}`)).status).toBe(404);
  });

  test("P3-13: trang nhóm phân trang bằng liên kết thường", async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto("/phu-kien-man-led/");
    const trang1 = await page.locator('main h3:not([aria-labelledby="chung-toi-la-ai"] h3)').allTextContents();
    await page.getByRole("link", { name: "Trang sau →" }).click();
    await expect(page).toHaveURL(/\?trang=2$/);
    const trang2 = await page.locator('main h3:not([aria-labelledby="chung-toi-la-ai"] h3)').allTextContents();
    expect(trang2.length).toBeGreaterThan(0);
    expect(trang2.filter((t) => trang1.includes(t))).toEqual([]);
    expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toMatch(/\/phu-kien-man-led\/\?trang=2$/);
    await ctx.close();
  });
});
