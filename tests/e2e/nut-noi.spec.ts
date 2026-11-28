/**
 * Nút nổi + hộp liên hệ 3 lựa chọn (Mạnh chốt 28/11: khối CTA Zalo · Gọi điện · Để lại số nằm trong popup nút nổi).
 * - Mở bằng chuột, bàn phím, cảm ứng; Esc đóng, focus về nút.
 * - Thẻ là tablist: mũi tên đổi thẻ; thẻ Gọi điện có link tel: từ global Liên hệ.
 * - Form "Để lại số": báo lỗi khi thiếu số điện thoại hoặc loại sản phẩm; trang sản phẩm chọn sẵn loại sản phẩm.
 * - Gửi thật một bản ghi đánh dấu TEST (ô Model quan tâm chứa "TEST e2e nút nổi"), kiểm trong DB.
 * Mạnh chốt 28/11: máy tính mở bằng nút nổi góc phải (bỏ nút "Zalo" đầu trang); điện thoại (≤ 760 px) nút nổi ẩn, nút
 * "Zalo" đầu trang mở cùng hộp (tấm trượt từ dưới). Mỗi khổ chỉ có MỘT nút mở hộp đang hiện.
 */
import { randomInt } from "node:crypto";

import nextEnv from "@next/env";
import { expect, test, type Page } from "@playwright/test";
import pg from "pg";

nextEnv.loadEnvConfig(process.cwd());

const TRANG_SP = "/man-hinh-led-p1-25-trong-nha/";
const ipGia = () => `10.${randomInt(1, 250)}.${randomInt(1, 250)}.${randomInt(1, 250)}`;

/** Nút mở hộp đang hiện: nút nổi (máy tính) hoặc nút "Zalo" đầu trang (điện thoại). */
const nutMo = (page: Page) => page.getByRole("button", { name: /Zalo, gọi điện hoặc để lại số/ }).filter({ visible: true });

async function moHop(page: Page) {
  await expect(nutMo(page)).toHaveCount(1);
  await nutMo(page).click();
  const hop = page.getByRole("dialog", { name: "Liên hệ SKV Lighting" });
  await expect(hop).toBeVisible();
  return hop;
}

test("chuột: mở hộp, thẻ Zalo mặc định có nút mở Zalo; Esc đóng, focus về nút", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const nut = nutMo(page);
  const hop = await moHop(page);
  await expect(hop.getByRole("tab", { name: "Zalo" })).toHaveAttribute("aria-selected", "true");
  await expect(hop.getByRole("link", { name: "Mở Zalo chat" })).toHaveAttribute("href", /zalo\.me\//);
  await page.keyboard.press("Escape");
  await expect(hop).toBeHidden();
  await expect(nut).toBeFocused();
});

test("bàn phím: Enter mở, mũi tên sang thẻ Gọi điện có link tel:", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const nut = nutMo(page);
  await nut.focus();
  await page.keyboard.press("Enter");
  const hop = page.getByRole("dialog", { name: "Liên hệ SKV Lighting" });
  await expect(hop).toBeVisible();
  await hop.getByRole("tab", { name: "Zalo" }).focus();
  await page.keyboard.press("ArrowRight");
  const goi = hop.getByRole("tab", { name: "Gọi điện" });
  await expect(goi).toBeFocused();
  await expect(goi).toHaveAttribute("aria-selected", "true");
  await expect(hop.getByRole("link", { name: "Gọi ngay" })).toHaveAttribute("href", /^tel:\d{9,11}$/);
  await page.keyboard.press("End");
  await expect(hop.getByRole("tab", { name: "Để lại số" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await expect(hop).toBeHidden();
});

test("cảm ứng: chạm nút mở hộp", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: false });
  const page = await ctx.newPage();
  await page.goto("/", { waitUntil: "networkidle" });
  await nutMo(page).tap();
  const hop = page.getByRole("dialog", { name: "Liên hệ SKV Lighting" });
  await expect(hop).toBeVisible();
  await hop.getByRole("tab", { name: "Để lại số" }).tap();
  await expect(hop.getByLabel(/Số điện thoại/)).toBeVisible();
  await ctx.close();
});

test("form: thiếu số điện thoại và loại sản phẩm → báo lỗi rõ cạnh từng ô", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const hop = await moHop(page);
  await hop.getByRole("tab", { name: "Để lại số" }).click();
  await hop.getByRole("button", { name: "Gửi, SKV gọi lại" }).click();
  const so = hop.getByLabel(/Số điện thoại/);
  await expect(so).toHaveAttribute("aria-invalid", "true");
  await expect(so).toBeFocused();
  await expect(hop.getByText("Nhập số điện thoại để SKV gọi lại.")).toBeVisible();
  await expect(hop.getByLabel(/Cần tư vấn về/)).toHaveAttribute("aria-invalid", "true");
  await expect(hop.getByText("Chọn loại sản phẩm bạn cần tư vấn.")).toBeVisible();
  await so.fill("0912");
  await hop.getByRole("button", { name: "Gửi, SKV gọi lại" }).click();
  await expect(hop.getByText(/Số chưa đúng/)).toBeVisible();
});

test("trang sản phẩm: loại sản phẩm chọn sẵn; gửi được một bản ghi TEST", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": ipGia() });
  await page.goto(TRANG_SP, { waitUntil: "networkidle" });
  const hop = await moHop(page);
  await hop.getByRole("tab", { name: "Để lại số" }).click();
  await expect(hop.getByLabel(/Cần tư vấn về/)).toHaveValue("Màn hình LED");
  await expect(hop.getByText(/Sản phẩm đang xem: Màn hình Led P1\.25/)).toBeVisible();

  const so = `09${randomInt(10_000_000, 99_999_999)}`;
  await hop.getByLabel(/Số điện thoại/).fill(so);
  // Đánh dấu TEST: ghi vào ô sản phẩm ẩn ngay trước khi gửi.
  await hop.locator('input[name="sanPham"]').evaluate((o: HTMLInputElement) => (o.value = "TEST e2e nút nổi"));
  const [res] = await Promise.all([page.waitForResponse((r) => r.url().endsWith("/api/bao-gia") && r.request().method() === "POST"), hop.getByRole("button", { name: "Gửi, SKV gọi lại" }).click()]);
  expect(res.status()).toBe(200);
  await expect(hop.getByRole("status")).toContainText("Đã nhận");

  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    const r = await db.query("select san_pham, trang_gui from yeu_cau_bao_gia where so_dien_thoai = $1", [so]);
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0].san_pham).toBe("Màn hình LED · TEST e2e nút nổi");
    expect(r.rows[0].trang_gui).toBe(TRANG_SP);
  } finally {
    await db.end();
  }
});
