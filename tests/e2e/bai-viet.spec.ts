/**
 * Phase 5 (US3) — quickstart 3 (bài, trang, chuyên mục, công trình) và 4: bài, chuyên mục, trang thường, công trình ở đúng
 * đường dẫn cũ; /tin-tuc/ và /cong-trinh/; chuyển hướng Rank Math một bước; 410; shortcode Flatsome không mất nội dung;
 * nội dung đọc được khi tắt JavaScript. Dữ liệu: bộ nhập WordPress (npm run nhap:wp -- --nhap chuyen-muc,trang,bai-viet,…).
 */
import nextEnv from "@next/env";
import { expect, test, type APIRequestContext } from "@playwright/test";

nextEnv.loadEnvConfig(process.cwd());
const GOC = process.env.E2E_BASE_URL ?? "http://localhost:8080";
const CHO_SUA_CMS = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(GOC) && Boolean(process.env.FIXTURE_ADMIN_EMAIL);
const BAI_CO_SP = "/den-chieu-logo-giai-phap-moi-nang-tam-thuong-hieu-uu-viet-hien-dai/";

async function dangNhap(email?: string, password?: string) {
  const r = await fetch(`${GOC}/api/nguoi-dung/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
  const j = (await r.json()) as { token: string; user: { id: number } };
  return { token: j.token, id: j.user.id };
}

test("P5-08: hai nhân viên sửa cùng bài → mỗi phiên bản ghi đúng người; khôi phục ghi người khôi phục; khách không thấy", async ({}, ti) => {
  test.skip(ti.project.name !== "may-tinh" || !CHO_SUA_CMS, "Sửa CMS — chạy một lần, chỉ trên bản thử của máy");
  const qt = await dangNhap(process.env.FIXTURE_ADMIN_EMAIL, process.env.FIXTURE_ADMIN_PASSWORD);
  const bt = await dangNhap(process.env.FIXTURE_BIEN_TAP_EMAIL, process.env.FIXTURE_BIEN_TAP_PASSWORD);
  const h = (tk: string) => ({ "content-type": "application/json", authorization: `JWT ${tk}` });
  // Codex P5-16: bài THỬ riêng (bản nháp, không có URL công khai) — không đụng bài đã nhập từ WordPress. Cuối test đưa vào thùng rác.
  const tao = await fetch(`${GOC}/api/bai-viet?draft=true`, {
    method: "POST",
    headers: h(qt.token),
    body: JSON.stringify({ tieuDe: "Bài thử e2e tác giả", slug: `e2e-tac-gia-${Date.now()}`, ngayDang: new Date().toISOString(), tomTat: "Gốc", _status: "draft" }),
  });
  expect(tao.status).toBe(201);
  const bai = ((await tao.json()) as { doc: { id: number } }).doc;
  type PB = { id: string; version: { tomTat?: string | null; nguoiSua?: number | null } };
  const dsPB = async () =>
    ((await (await fetch(`${GOC}/api/bai-viet/versions?where[parent][equals]=${bai.id}&sort=-id&limit=5&depth=0`, { headers: h(qt.token) })).json()) as { docs: PB[] }).docs;
  const sua = (tk: string, tomTat: string) =>
    fetch(`${GOC}/api/bai-viet/${bai.id}?draft=true`, { method: "PATCH", headers: h(tk), body: JSON.stringify({ tomTat, _status: "draft" }) });
  try {
    const truoc = (await dsPB())[0];
    expect(truoc.version.nguoiSua).toBe(qt.id);
    expect((await sua(qt.token, "Tóm tắt thử A")).status).toBe(200);
    expect((await sua(bt.token, "Tóm tắt thử B")).status).toBe(200);
    const [b, a] = await dsPB();
    expect([a.version.tomTat, a.version.nguoiSua]).toEqual(["Tóm tắt thử A", qt.id]);
    expect([b.version.tomTat, b.version.nguoiSua]).toEqual(["Tóm tắt thử B", bt.id]);
    // Biên tập khôi phục bản đầu → phiên bản mới ghi người khôi phục.
    expect((await fetch(`${GOC}/api/bai-viet/versions/${truoc.id}`, { method: "POST", headers: h(bt.token) })).status).toBe(200);
    const [moi] = await dsPB();
    expect([moi.version.tomTat, moi.version.nguoiSua]).toEqual(["Gốc", bt.id]);
    // Khách: bản nháp không đọc được; bài công khai (chỉ ĐỌC) không trả trường nguoiSua.
    expect((await fetch(`${GOC}/api/bai-viet/${bai.id}?depth=0`)).status).toBe(404);
    const cong = ((await (await fetch(`${GOC}/api/bai-viet?where[slug][equals]=phan-mem-ledset&depth=0`)).json()) as { docs: Record<string, unknown>[] }).docs[0];
    expect(cong).toBeTruthy();
    expect(Object.keys(cong)).not.toContain("nguoiSua");
  } finally {
    // Codex P5-16 (lượt 3): PATCH KHÔNG kèm draft=true — có draft=true Payload chỉ ghi phiên bản, bản chính không vào thùng rác.
    const rac = await fetch(`${GOC}/api/bai-viet/${bai.id}`, { method: "PATCH", headers: h(qt.token), body: JSON.stringify({ deletedAt: new Date().toISOString() }) });
    expect(rac.status).toBe(200);
    const kt = (await (await fetch(`${GOC}/api/bai-viet/${bai.id}?trash=true&depth=0`, { headers: h(qt.token) })).json()) as { deletedAt?: string | null };
    expect(kt.deletedAt).toBeTruthy();
  }
});

async function maCuoi(request: APIRequestContext, u: string) {
  return (await request.get(u)).status();
}

test.describe("bài viết, chuyên mục, trang, công trình", () => {
  test.beforeEach(({}, ti) => test.skip(ti.project.name !== "may-tinh", "Kiểm nội dung — chạy một lần (khổ màn kiểm ở các test giao diện)"));

  test("bài ở đúng URL cũ: định danh, canonical, ngày, JSON-LD, sản phẩm liên quan sống", async ({ page, request }) => {
    const r = await page.goto(BAI_CO_SP);
    expect(r?.status()).toBe(200);
    await expect(page.locator('meta[name="skv:id"]')).toHaveAttribute("content", "bai-viet:2704");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${BAI_CO_SP.replace(/[/.-]/g, "\\$&")}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("article time").first()).toHaveAttribute("datetime", /^\d{4}-\d{2}-\d{2}T/);
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.some((x) => x.includes('"NewsArticle"') || x.includes('"Article"'))).toBe(true); // sườn Cho máy đọc: NewsArticle cho tin, Article cho kiến thức/so sánh/dự án
    const sp = page.locator("#sp-lien-quan ~ div a");
    expect(await sp.count()).toBeGreaterThan(0);
    for (const href of await sp.evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) expect(await maCuoi(request, href), href).toBe(200);
  });

  test("chuyên mục phân trang ?trang=; vượt phạm vi → 404", async ({ page, request }) => {
    await page.goto("/hoat-dong-doanh-nghiep/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hoạt động doanh nghiệp");
    await expect(page.getByText("71 bài viết")).toBeVisible();
    await expect(page.locator("main [class*='luoi'] > a")).toHaveCount(60);
    expect((await request.get("/hoat-dong-doanh-nghiep/?trang=2")).status()).toBe(200);
    expect((await request.get("/hoat-dong-doanh-nghiep/?trang=3", { maxRedirects: 0 })).status()).toBe(404);
    // 23/11: Hoạt động doanh nghiệp nằm trong menu Về SKV → breadcrumb Trang chủ › Về SKV › Hoạt động doanh nghiệp.
    await expect(page.locator('nav[aria-label="Vị trí trang"] a[href="/ve-skv-lighting/"]')).toHaveCount(1);
    await expect(page.locator('nav[aria-label="Chuyên mục"] a[aria-current="page"]')).toHaveText("Hoạt động doanh nghiệp");
  });

  test("/tin-tuc/: mọi bài, mới nhất trước, phân trang tới trang cuối; ?trang sai → 404", async ({ page, request }) => {
    await page.goto("/tin-tuc/");
    await expect(page.locator('meta[name="skv:id"]')).toHaveAttribute("content", "tuyen-co-dinh:tin-tuc");
    // Trong <main>: ô tìm kiếm ở đầu trang (FR-018) cũng có chữ "bài viết".
    const tong = Number((await page.locator("main").getByText(/[\d.]+\s*bài viết/).first().textContent())!.match(/([\d.]+)\s*bài viết/)![1].replace(/\./g, ""));
    expect(tong).toBeGreaterThan(800);
    const cuoi = Math.ceil(tong / 60);
    expect((await request.get(`/tin-tuc/?trang=${cuoi}`)).status()).toBe(200);
    for (const q of [`?trang=${cuoi + 1}`, "?trang=0", "?trang=abc", "?trang=1&trang=2"]) expect((await request.get(`/tin-tuc/${q}`, { maxRedirects: 0 })).status(), q).toBe(404);
    const ngay = await page.locator("main time").evaluateAll((ts) => ts.map((t) => t.getAttribute("datetime")!));
    expect(ngay.length).toBe(60);
    expect([...ngay].sort().reverse()).toEqual(ngay); // mới nhất trước
    await expect(page.locator('nav[aria-label="Chuyên mục"] a[href^="/hoat-dong-doanh-nghiep/"]')).toHaveCount(1);
  });

  test("/cong-trinh/: thẻ trỏ tới bài dự án gốc (đích sống), không hiện ghi chú nội bộ “Chờ sếp điền”", async ({ page, request }) => {
    await page.goto("/cong-trinh/");
    await expect(page.locator('meta[name="skv:id"]')).toHaveAttribute("content", "tuyen-co-dinh:cong-trinh");
    await expect(page.getByText("43 công trình")).toBeVisible();
    await expect(page.locator('a[href="/lap-dat-man-hinh-led-hoi-truong-leyard-gxy2-5-tai-dien-bien/"]')).toHaveCount(1);
    // Người dùng 23/11: bỏ thông báo nội bộ khỏi giao diện khách — ô thiếu dữ liệu thì ẩn.
    await expect(page.getByText("Chờ sếp điền")).toHaveCount(0);
    const ds = await page.locator("main [class*='luoi'] > a").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
    expect(ds.length).toBe(43);
    for (const href of ds.slice(0, 10)) expect(await maCuoi(request, href), href).toBe(200);
  });

  test("trang con nhiều tầng: vị trí qua trang cha; tiêu đề mục accordion của Flatsome còn nguyên", async ({ page }) => {
    const r = await page.goto("/ve-skv-lighting/tuyen-dung/");
    expect(r?.status()).toBe(200);
    await expect(page.locator('nav[aria-label="Vị trí trang"] a[href="/ve-skv-lighting/"]')).toHaveCount(1);
    await expect(page.locator("article h3", { hasText: "Nhân viên kinh doanh" })).toHaveCount(1);
    await expect(page.locator('meta[name="skv:id"]')).toHaveAttribute("content", "trang:5258");
  });

  test("ảnh trong gallery Flatsome (ux_gallery) thành ảnh thật, không còn shortcode", async ({ page }) => {
    await page.goto("/ve-skv-lighting/loi-gioi-thieu/");
    const anh = await page.locator('article img[src^="/wp-content/uploads/"]').count();
    expect(anh).toBeGreaterThanOrEqual(11);
    expect(await page.locator("article").innerText()).not.toMatch(/\[\/?(ux_|gallery|block|button)/);
  });

  test("P5-03: ảnh và PDF bài/trang tham chiếu đều tải được (200)", async ({ page, request }) => {
    for (const u of ["/ve-skv-lighting/loi-gioi-thieu/", "/phan-mem-ledset/", "/tai-du-lieu-den-san-khau/"]) {
      await page.goto(u);
      const ds = await page.locator('article [src^="/wp-content/uploads/"], article a[href^="/wp-content/uploads/"]').evaluateAll((els) =>
        [...new Set(els.map((e) => e.getAttribute("src") ?? e.getAttribute("href")!))],
      );
      expect(ds.length, u).toBeGreaterThan(0);
      for (const d of ds) expect((await request.head(d)).status(), `${u} → ${d}`).toBe(200);
    }
    await page.goto("/phan-mem-ledset/");
    await expect(page.locator('article a[href="/wp-content/uploads/2024/09/ledset-manuals.pdf"]')).toHaveCount(1);
  });

  test("Rank Math: 301 một bước tới trang sống; bài khử khuẩn: 410", async ({ request }) => {
    const r = await request.get("/top-10-loai-may-phun-khoi-san-khau-thong-dung-nhat/", { maxRedirects: 0 });
    expect(r.status()).toBe(301);
    const den = new URL(r.headers().location, "http://x").pathname;
    expect(den).toBe("/may-tao-khoi/");
    expect((await request.get(den, { maxRedirects: 0 })).status()).toBe(200);
    expect((await request.get("/khu-mui-o-to-hieu-qua-tai-nha-diet-9999-vi-khuan-nam-moc/", { maxRedirects: 0 })).status()).toBe(410);
  });

  test("tắt JavaScript: nội dung bài, danh sách tin tức đọc được", async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const p = await ctx.newPage();
    await p.goto(BAI_CO_SP);
    expect((await p.locator('[data-van="noi-dung-bai"]').innerText()).length).toBeGreaterThan(300);
    await p.goto("/tin-tuc/");
    await expect(p.locator("main [class*='luoi'] > a")).toHaveCount(60);
    await ctx.close();
  });
});

test("trang bài viết ở mọi khổ: không tràn ngang, không lỗi console", async ({ page }) => {
  const loi: string[] = [];
  page.on("console", (m) => m.type() === "error" && loi.push(m.text()));
  page.on("pageerror", (e) => loi.push(String(e)));
  for (const u of [BAI_CO_SP, "/tin-tuc/", "/cong-trinh/", "/hoat-dong-doanh-nghiep/", "/ve-skv-lighting/tuyen-dung/"]) {
    await page.goto(u);
    const tran = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(tran, u).toBeLessThanOrEqual(1);
  }
  // Ảnh chưa có ở máy (thư mục uploads chưa tải) → 404; iframe YouTube bên thứ ba ghi "Permissions policy violation".
  expect(loi.filter((x) => !/net::ERR|404|Failed to load resource|Permissions policy violation/i.test(x))).toEqual([]);
});
