import { defineConfig, devices } from "@playwright/test";

// Kiểm trên bản production chạy sau Caddy (quickstart): http://localhost:8080.
// Dùng Chrome đã cài trên máy (channel "chrome") để khỏi tải trình duyệt riêng của Playwright.
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:8080";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  retries: 0,
  // Tuần tự: các test dùng chung một DB và một tài khoản quản trị thử; đăng nhập song song làm phiên (sessions) của
  // Payload ghi đè nhau → token trước bị từ chối 403.
  workers: 1,
  reporter: [["list"]],
  use: { baseURL, channel: "chrome", locale: "vi-VN" },
  projects: [
    { name: "may-tinh", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } } },
    { name: "may-tinh-bang", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1024, height: 768 } } },
    { name: "dien-thoai", use: { ...devices["Pixel 7"], channel: "chrome", viewport: { width: 390, height: 844 } } },
  ],
});
