/**
 * Trang chủ mới (26/11, theo bản mẫu người dùng duyệt /images/mau/thu2/trang-chu.html): video đầu trang, không gian,
 * công trình 3 cột, thiết bị, hãng phân phối, kiến thức, khối kết Zalo. Không nút báo giá, không nút gọi.
 */
import { expect, test } from "@playwright/test";

const KHOI = [
  "Bạn làm cho không gian nào?",
  "Công trình SKV đã bàn giao",
  "Thiết bị SKV cung cấp",
  "Phân phối chính hãng, hỗ trợ kỹ thuật tận nơi",
  "Kiến thức trước khi làm màn",
];

test("trang chủ: đủ khối, không lỗi console, không tràn ngang", async ({ page }) => {
  const loi: string[] = [];
  page.on("console", (m) => m.type() === "error" && loi.push(m.text()));
  page.on("pageerror", (e) => loi.push(e.message));
  const r = await page.goto("/");
  expect(r?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Màn hình LED, lắp đặt trọn gói");
  for (const t of KHOI) await expect(page.getByRole("heading", { level: 2, name: t })).toBeVisible();
  const tran = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(tran, "tràn ngang").toBeLessThanOrEqual(0);
  expect(loi.filter((x) => !/net::ERR_ABORTED|media resource/i.test(x))).toEqual([]);
});

test("không nút báo giá, không nút gọi; khối kết có Zalo và trang Liên hệ", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: /báo giá/i })).toHaveCount(0);
  await expect(page.locator('a[href^="/bao-gia/"]')).toHaveCount(0);
  await expect(page.locator('main a[href^="https://zalo.me/"]').first()).toBeVisible();
  await expect(page.locator('main a[href="/lien-he/"]').first()).toBeVisible();
});

test("mọi liên kết nội bộ trên trang chủ đều tới trang có thật", async ({ page, request }) => {
  await page.goto("/");
  const ds = [...new Set(await page.locator('main a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")!)))];
  expect(ds.length).toBeGreaterThan(10);
  for (const u of ds) expect((await request.get(u)).status(), u).toBeLessThan(400);
});

test("giảm chuyển động: video đầu trang không tự chạy", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  await page.waitForTimeout(1500);
  const chay = await page.locator("main video").first().evaluate((v: HTMLVideoElement) => !v.paused);
  expect(chay).toBe(false);
  await ctx.close();
});

test("tắt JavaScript: đủ tiêu đề và liên kết Zalo", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const t of KHOI) await expect(page.getByRole("heading", { level: 2, name: t })).toBeVisible();
  await expect(page.locator('main a[href^="https://zalo.me/"]').first()).toBeVisible();
  await ctx.close();
});
