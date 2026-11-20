/**
 * T059 — Trang chủ "từng cảnh" ở 1440 / 1024 / 390 px: đủ các cảnh của bản duyệt, 0 lỗi console, không tràn ngang,
 * gọi/Zalo ≤ 2 chạm, chạy được khi tắt JavaScript, form gửi được. So hình với bản duyệt làm bằng mắt (ảnh chụp lưu ở
 * du-lieu/bao-cao/trang-chu-<khổ>.png).
 */
import { expect, test } from "@playwright/test";

const CANH = ["#man-led", "#diem-anh", "#den-san-khau", "#san-pham", "#cong-trinh", "#doi-tac", "#quy-trinh", "#bao-gia"];

test("trang chủ: đủ cảnh, không lỗi console, không tràn ngang", async ({ page }, ti) => {
  const loi: string[] = [];
  page.on("console", (m) => m.type() === "error" && loi.push(m.text()));
  page.on("pageerror", (e) => loi.push(String(e)));
  const r = await page.goto("/");
  expect(r?.status()).toBe(200);
  for (const c of CANH) await expect(page.locator(c)).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Sống động");
  await expect(page.locator("#doi-tac .logos img")).toHaveCount(10);
  // cuộn hết trang để các cảnh chạy (canvas, video, ảnh lười)
  for (let y = 0; y < 30; y++) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(800);
  const tran = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(tran, "tràn ngang").toBeLessThanOrEqual(0);
  // Bỏ qua lỗi tải video do trình duyệt tự hủy khi cuộn nhanh (không phải lỗi trang).
  expect(loi.filter((x) => !/net::ERR_ABORTED|media resource/i.test(x))).toEqual([]);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `du-lieu/bao-cao/trang-chu-${ti.project.name}.png` });
});

test("gọi và Zalo trong tối đa 2 lần chạm từ đầu trang", async ({ page }) => {
  await page.goto("/");
  // Chạm 1: nút gọi ở đầu trang (luôn có).
  const goi = page.locator('a[href^="tel:"]:visible').first();
  await expect(goi).toBeVisible();
  // Zalo: chạm "Nhận báo giá" (1) → khung liên hệ có "Nhắn Zalo" (2).
  await page.locator('.hero__copy a[href="#nhan-bao-gia"]').click();
  await expect(page.locator('#bao-gia a[href^="https://zalo.me/"]')).toBeVisible();
});

test("tắt JavaScript: đủ chữ, ảnh tĩnh, gọi/Zalo, form gửi được", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('#bao-gia a[href^="tel:"]').first()).toBeVisible();
  await expect(page.locator('#bao-gia a[href^="https://zalo.me/"]')).toBeVisible();
  await expect(page.locator("form#nhan-bao-gia")).toHaveAttribute("action", "/api/bao-gia");
  await expect(page.locator("form#nhan-bao-gia")).toHaveAttribute("method", "post");
  await ctx.close();
});

test("form trang chủ (có JS): số sai báo lỗi cạnh ô; đúng → “Đã nhận”", async ({ page }, ti) => {
  test.skip(ti.project.name !== "may-tinh", "Gửi thật — chạy một lần");
  await page.goto("/#nhan-bao-gia");
  await page.fill('form#nhan-bao-gia input[name="soDienThoai"]', "abc");
  await page.click("form#nhan-bao-gia button[type=submit]");
  await expect(page.locator("#phone-msg")).toBeVisible();
  await page.fill('form#nhan-bao-gia input[name="soDienThoai"]', `09${String(Date.now()).slice(-8)}`);
  await page.click("form#nhan-bao-gia button[type=submit]");
  await expect(page.locator(".quote__done")).toBeVisible();
});
