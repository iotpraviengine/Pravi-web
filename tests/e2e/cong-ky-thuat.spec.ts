/**
 * Cổng kỹ thuật T009 — chạy trên bản production sau Caddy (quickstart 1).
 *   npx playwright test tests/e2e/cong-ky-thuat.spec.ts --project=may-tinh
 * Tài khoản quản trị thử đọc từ .env.local (FIXTURE_ADMIN_*), không in ra.
 */
import { expect, test } from "@playwright/test";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const MA = (u: string, init?: RequestInit) => fetch(new URL(u, "http://localhost:8080"), { redirect: "manual", ...init });

test("mã trạng thái: 200, 301 một bước, 410, 404", async () => {
  const cases: [string, number, string?][] = [
    ["/", 200],
    ["/trang-thu/", 200],
    ["/ve-skv/tuyen-dung/", 200],
    ["/Trang-Thu", 301, "/trang-thu/"],
    ["/trang-thu", 301, "/trang-thu/"],
    ["/trang-cu/", 301, "/trang-thu/"],
    ["/Trang-Cu?utm_source=fb", 301, "/trang-thu/?utm_source=fb"],
    ["/trang-thu/?utm_source=x", 200],
    ["/bai-khu-khuan-thu/", 410],
    ["/khong-co-trang-nay/", 404],
  ];
  for (const [url, code, den] of cases) {
    const res = await MA(url);
    expect(res.status, url).toBe(code);
    if (den) {
      const loc = new URL(res.headers.get("location") ?? "", "http://localhost:8080");
      expect(loc.pathname + loc.search, url).toBe(den);
      // đúng một bước: đích trả 200
      expect((await MA(loc.pathname + loc.search)).status, `${url} → đích`).toBe(200);
    }
  }
});

test("trang quản trị đăng nhập được và hiện bảng điều khiển", async ({ page }) => {
  const email = process.env.FIXTURE_ADMIN_EMAIL;
  const password = process.env.FIXTURE_ADMIN_PASSWORD;
  test.skip(!email || !password, "Chưa đặt FIXTURE_ADMIN_* trong .env.local");
  await page.goto("/admin/login/");
  await page.locator('input[name="email"]').fill(email!);
  await page.locator('input[name="password"]').fill(password!);
  await page.getByRole("button", { name: /đăng nhập/i }).click();
  await expect(page).toHaveURL(/\/admin\/?$/, { timeout: 20_000 });
  // Thẻ bộ sưu tập phải hiện trong phần thân bảng điều khiển (không chỉ ở menu bên) — cần importMap đã sinh.
  await expect(page.locator("main, .dashboard, [class*='dashboard']").getByText(/Trang thử/i).first()).toBeVisible({ timeout: 20_000 });
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: "du-lieu/bao-cao/cong-ky-thuat-admin.png" });
});

test("POST /api/bao-gia trả JSON (đủ kiểm ở bao-gia.spec.ts)", async () => {
  const res = await MA("/api/bao-gia", { method: "POST", headers: { "content-type": "application/json" }, body: '{"soDienThoai":"0912345678"}' });
  // Qua Caddy mọi yêu cầu thử chung một IP: có thể đã chạm giới hạn 5 lần/10 phút do các test trước → 429 cũng đúng.
  expect([200, 429]).toContain(res.status);
  expect(typeof (await res.json()).ok).toBe("boolean");
});
