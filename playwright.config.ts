import { defineConfig, devices } from "@playwright/test";

// Kiểm trên bản production chạy sau Caddy (quickstart): http://localhost:8080.
// Dùng Chrome đã cài trên máy (channel "chrome") để khỏi tải trình duyệt riêng của Playwright.
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:8080";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL, channel: "chrome", locale: "vi-VN" },
  projects: [
    { name: "may-tinh", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } } },
    { name: "may-tinh-bang", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1024, height: 768 } } },
    { name: "dien-thoai", use: { ...devices["Pixel 7"], channel: "chrome", viewport: { width: 390, height: 844 } } },
  ],
});
