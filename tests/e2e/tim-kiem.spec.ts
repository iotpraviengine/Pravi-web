import { expect, test, type Page } from "@playwright/test";

/**
 * Trang /tim-kiem/ (làm lại 23/11): độ chính xác (H2 trước đây ra 51 kết quả), thẻ Tất cả / Sản phẩm / Bài viết có số đếm,
 * phân trang giữ q + loai + trang trên URL, Quay lại / Tiến tới khôi phục, nút xóa, trạng thái rỗng, không dấu = có dấu,
 * điện thoại không tràn ngang. Dữ liệu theo bản nhập WordPress 16/11.
 */
const ex = expect.configure({ timeout: 20_000 });
const trangThai = (page: Page) => page.locator("main [role=status]");
const soThe = async (page: Page, nhan: string) => {
  const t = (await page.locator(".container nav[aria-label='Lọc kết quả theo loại'] li").filter({ hasText: nhan }).innerText()).replace(/\./g, "");
  return Number(t.match(/(\d+)\s*$/)?.[1]);
};
const tenSanPham = (page: Page) => page.locator("#kq-san-pham + ul h3").allInnerTexts();

test("H2: chỉ đúng sản phẩm H2, không H-20V / H-2VSD; bài có H2 ở tiêu đề lên đầu", async ({ page }) => {
  await page.goto("/tim-kiem/?q=H2");
  await expect(page.locator("h1")).toHaveText("Tìm kiếm");
  await expect(page.locator("#tim-trang")).toHaveValue("H2");
  const sp = await tenSanPham(page);
  expect(sp[0]).toMatch(/H2$/i);
  for (const t of sp) expect(t, t).not.toMatch(/H-2\d|H-2VSD|H2\d/i);
  expect(await soThe(page, "Sản phẩm")).toBeLessThanOrEqual(3);
  expect(await soThe(page, "Tất cả")).toBeLessThan(25);
  await expect(page.locator("#kq-bai-viet + ul h3").first()).toContainText("H2");
});

test("có dấu = không dấu: 'máy phun khói' / 'may phun khoi', 'màn hình led' / 'man hinh led'", async ({ page }) => {
  for (const [a, b] of [
    ["máy phun khói", "may phun khoi"],
    ["màn hình led", "man hinh led"],
  ]) {
    await page.goto(`/tim-kiem/?q=${encodeURIComponent(a)}`);
    const tongA = await soThe(page, "Tất cả");
    const dauA = await tenSanPham(page);
    await page.goto(`/tim-kiem/?q=${encodeURIComponent(b)}`);
    expect(await soThe(page, "Tất cả"), b).toBe(tongA);
    expect(await tenSanPham(page), b).toEqual(dauA);
    expect(tongA).toBeGreaterThan(0);
  }
});

test("thẻ, phân trang, Quay lại / Tiến tới giữ q + loai + trang", async ({ page }) => {
  await page.goto("/tim-kiem/?q=may%20phun%20khoi");
  const tongSp = await soThe(page, "Sản phẩm");
  expect(tongSp).toBeGreaterThan(24);
  await page.locator("nav[aria-label='Lọc kết quả theo loại'] a", { hasText: "Sản phẩm" }).click();
  await ex(page).toHaveURL(/\?q=may\+phun\+khoi&loai=san-pham$/);
  await ex(trangThai(page)).toContainText(`${tongSp} sản phẩm`);
  await expect(page.locator("#kq-san-pham + ul > li")).toHaveCount(24);
  const dau1 = (await tenSanPham(page))[0];
  await page.getByRole("link", { name: "Trang 2" }).click();
  await ex(page).toHaveURL(/loai=san-pham&trang=2$/);
  await ex(trangThai(page)).toContainText("trang 2/");
  const dau2 = (await tenSanPham(page))[0];
  expect(dau2).not.toBe(dau1);
  await page.goBack();
  await ex(page).toHaveURL(/loai=san-pham$/);
  await ex(page.locator("#kq-san-pham + ul h3").first()).toHaveText(dau1);
  await page.goBack();
  await ex(page).toHaveURL(/\?q=may%20phun%20khoi$/);
  await ex(page.locator("#kq-bai-viet")).toBeVisible();
  await page.goForward();
  await ex(page).toHaveURL(/loai=san-pham$/);
  await expect(page.locator("#tim-trang")).toHaveValue("may phun khoi");
});

test("gõ truy vấn mới + Enter về thẻ Tất cả; nút xóa làm trống ô", async ({ page }) => {
  await page.goto("/tim-kiem/?q=H2&loai=bai-viet");
  const o = page.locator("#tim-trang");
  await page.getByRole("button", { name: "Xóa nội dung ô tìm" }).click();
  await expect(o).toHaveValue("");
  await expect(o).toBeFocused();
  await o.fill("KU20");
  await o.press("Enter");
  await ex(page).toHaveURL(/\/tim-kiem\/\?q=KU20$/);
  await ex(page.locator("#kq-san-pham + ul h3").first()).toHaveText(/KU20/);
});

test("không có kết quả: giữ truy vấn, gợi ý mã model, liên kết /san-pham/; không truy vấn: chỉ ô + một gợi ý", async ({ page }) => {
  await page.goto("/tim-kiem/?q=khongcogi123");
  await expect(trangThai(page)).toContainText("Không tìm thấy");
  await expect(page.locator("#tim-trang")).toHaveValue("khongcogi123");
  await expect(page.locator("main a[href='/san-pham/']")).toBeVisible();
  await page.goto("/tim-kiem/");
  await expect(page.locator("#tim-trang")).toHaveValue("");
  await expect(page.locator("main section")).toHaveCount(0);
  await expect(page.locator("main")).toContainText("mã model");
});

test("tham số lạ: loai sai → Tất cả, trang vượt → trang cuối", async ({ page }) => {
  await page.goto("/tim-kiem/?q=may%20phun%20khoi&loai=abc&trang=99");
  await expect(page.locator("nav[aria-label='Lọc kết quả theo loại'] [aria-current=page]")).toContainText("Tất cả");
  await page.goto("/tim-kiem/?q=may%20phun%20khoi&loai=san-pham&trang=99");
  await expect(trangThai(page)).toContainText(/trang (\d+)\/\1/);
});

test("điện thoại / mọi khổ: không tràn ngang", async ({ page }) => {
  await page.goto("/tim-kiem/?q=man%20hinh%20led&loai=bai-viet");
  const tran = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(tran).toBeLessThanOrEqual(0);
});
