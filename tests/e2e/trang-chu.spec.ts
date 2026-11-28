/**
 * Trang chủ mới (26/11, theo bản mẫu người dùng duyệt /images/mau/thu2/trang-chu.html): đầu trang ảnh công trình (thay video
 * 27/11), không gian, công trình 3 cột, thiết bị, hãng phân phối, kiến thức, khối kết Zalo. Không nút báo giá, không nút gọi.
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
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Màn hình LED cho mọi không gian");
  for (const t of KHOI) await expect(page.getByRole("heading", { level: 2, name: t })).toBeVisible();
  const tran = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(tran, "tràn ngang").toBeLessThanOrEqual(0);
  expect(loi.filter((x) => !/net::ERR_ABORTED|media resource/i.test(x))).toEqual([]);
});

test("không nút báo giá, không nút gọi; khối kết có Zalo và trang Liên hệ", async ({ page }) => {
  await page.goto("/");
  // Mạnh 28/11: số gọi chỉ nằm trong thẻ "Gọi điện" của hộp liên hệ nút nổi (#hop-zalo), không rải trên trang.
  expect(await page.locator('a[href^="tel:"]').evaluateAll((as) => as.filter((a) => !a.closest("#hop-zalo")).length)).toBe(0);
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

test("đầu trang: ảnh công trình tải được, không video tự chạy; hai liên kết cùng hàng, không chạm màn LED", async ({ page }) => {
  for (const [w, h] of [[1920, 1080], [1440, 900], [1280, 720], [1200, 800], [1024, 768], [390, 844], [360, 800]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("/");
    const hero = page.locator("main section").first();
    await expect(hero.locator("video")).toHaveCount(0);
    const anh = hero.locator("img").first();
    await expect(anh).toBeVisible();
    expect(await anh.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), `ảnh ${w}`).toBe(true);
    const nut = await hero.getByRole("link", { name: "Xem công trình" }).boundingBox();
    const lk = await hero.getByRole("link", { name: "Sản phẩm" }).boundingBox();
    expect(Math.abs(nut!.y + nut!.height / 2 - (lk!.y + lk!.height / 2)), `cùng hàng ${w}`).toBeLessThan(3);
    if (w >= 1200) {
      // chữ nằm trên mảng tường gỗ: bên phải màn (màn ~6–67 % bề ngang ảnh), trước dải lam (~94 %)
      const khung = (await hero.boundingBox())!;
      const h1 = (await hero.locator("h1").boundingBox())!;
      expect(Math.min(h1.x, nut!.x), `chạm màn ${w}`).toBeGreaterThan(khung.x + 0.67 * khung.width);
      expect(Math.max(h1.x + h1.width, lk!.x + lk!.width), `quá tường ${w}`).toBeLessThan(khung.x + 0.94 * khung.width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `tràn ngang ${w}`).toBeLessThanOrEqual(0);
  }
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
