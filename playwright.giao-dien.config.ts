import { defineConfig, devices } from "@playwright/test";

// Bộ chụp giao diện (DESIGN.md → Do's): chụp toàn trang các trang chính ở 360, 390 và 1440 px, so với ảnh chuẩn đã duyệt,
// kiểm tràn ngang, quy tắc điện thoại và axe. Chạy trên bản production sau Caddy (như e2e): http://localhost:8080.
//   npm run chup:giao-dien            → so với ảnh chuẩn; xem báo cáo trước/sau: npx playwright show-report bao-cao-giao-dien
//   npm run chup:giao-dien:cap-nhat   → ghi lại ảnh chuẩn sau khi đã duyệt thay đổi bằng mắt
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:8080";

export default defineConfig({
  testDir: "tests/giao-dien",
  snapshotPathTemplate: "tests/giao-dien/anh-chuan/{projectName}/{arg}{ext}",
  timeout: 90_000,
  retries: 0,
  workers: 2,
  reporter: [["list"], ["html", { outputFolder: "bao-cao-giao-dien", open: "never" }]],
  outputDir: "test-results/giao-dien",
  expect: {
    // Dữ liệu là DB thử cố định; cho lệch nhỏ vì khử răng cưa chữ / ảnh nén.
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled", caret: "hide", scale: "css" },
  },
  use: { baseURL, channel: "chrome", locale: "vi-VN", reducedMotion: "reduce" },
  projects: [
    { name: "dt-360", use: { ...devices["Pixel 7"], channel: "chrome", viewport: { width: 360, height: 740 } } },
    { name: "dt-390", use: { ...devices["Pixel 7"], channel: "chrome", viewport: { width: 390, height: 844 } } },
    { name: "mt-1440", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } } },
  ],
});
