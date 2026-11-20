/**
 * Phase 5 (US3) — quickstart 3 (bài, trang, chuyên mục, công trình) và 4: bài, chuyên mục, trang thường, công trình ở đúng
 * đường dẫn cũ; /tin-tuc/ và /cong-trinh/; chuyển hướng Rank Math một bước; 410; shortcode Flatsome không mất nội dung;
 * nội dung đọc được khi tắt JavaScript. Dữ liệu: bộ nhập WordPress (npm run nhap:wp -- --nhap chuyen-muc,trang,bai-viet,…).
 */
import { expect, test, type APIRequestContext } from "@playwright/test";

const BAI_CO_SP = "/den-chieu-logo-giai-phap-moi-nang-tam-thuong-hieu-uu-viet-hien-dai/";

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
    expect(ld.some((x) => x.includes('"BlogPosting"'))).toBe(true);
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
    await expect(page.locator('nav[aria-label="Vị trí trang"] a[href="/tin-tuc/"]')).toHaveCount(1);
  });

  test("/tin-tuc/: mọi bài, mới nhất trước, phân trang tới trang cuối; ?trang sai → 404", async ({ page, request }) => {
    await page.goto("/tin-tuc/");
    await expect(page.locator('meta[name="skv:id"]')).toHaveAttribute("content", "tuyen-co-dinh:tin-tuc");
    const tong = Number((await page.getByText(/bài viết/).first().textContent())!.match(/([\d.]+)\s*bài viết/)![1].replace(/\./g, ""));
    expect(tong).toBeGreaterThan(800);
    const cuoi = Math.ceil(tong / 60);
    expect((await request.get(`/tin-tuc/?trang=${cuoi}`)).status()).toBe(200);
    for (const q of [`?trang=${cuoi + 1}`, "?trang=0", "?trang=abc", "?trang=1&trang=2"]) expect((await request.get(`/tin-tuc/${q}`, { maxRedirects: 0 })).status(), q).toBe(404);
    const ngay = await page.locator("main time").evaluateAll((ts) => ts.map((t) => t.getAttribute("datetime")!));
    expect(ngay.length).toBe(60);
    expect([...ngay].sort().reverse()).toEqual(ngay); // mới nhất trước
    await expect(page.locator('nav[aria-label="Chuyên mục"] a[href="/hoat-dong-doanh-nghiep/"]')).toHaveCount(1);
  });

  test("/cong-trinh/: thẻ trỏ tới bài dự án gốc (đích sống), ô trống hiện “Chờ sếp điền”", async ({ page, request }) => {
    await page.goto("/cong-trinh/");
    await expect(page.locator('meta[name="skv:id"]')).toHaveAttribute("content", "tuyen-co-dinh:cong-trinh");
    await expect(page.getByText("43 công trình")).toBeVisible();
    await expect(page.locator('a[href="/lap-dat-man-hinh-led-hoi-truong-leyard-gxy2-5-tai-dien-bien/"]')).toHaveCount(1);
    await expect(page.getByText("Chờ sếp điền").first()).toBeVisible();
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
