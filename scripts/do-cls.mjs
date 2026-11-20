// Đo CLS trang chủ khi tải chậm (Codex P4-10 lượt 3: lớp `js` bật sau khi chunk chạy → CSS đổi bố cục).
// Chạy: node scripts/do-cls.mjs [url]  (mặc định http://localhost:8080/). Chỉ GET, không ghi gì.
import { chromium } from "@playwright/test";

const URL_ = process.argv[2] ?? "http://localhost:8080/";
const KHO = [
  { ten: "may-tinh", viewport: { width: 1440, height: 900 }, mobile: false },
  { ten: "dien-thoai", viewport: { width: 390, height: 844 }, mobile: true },
];
// "4G chậm": 9 Mbps xuống, 1,5 Mbps lên, RTT 170 ms; CPU chậm 4× cho điện thoại.
const MANG = { offline: false, latency: 170, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 };

const tr = await chromium.launch({ channel: "chrome" });
for (const k of KHO) {
  for (let lan = 1; lan <= 3; lan++) {
    const ctx = await tr.newContext({ viewport: k.viewport, isMobile: k.mobile, hasTouch: k.mobile });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp.send("Network.emulateNetworkConditions", MANG);
    if (k.mobile) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(() => {
      const w = window;
      w.__cls = 0;
      w.__dich = [];
      new PerformanceObserver((ds) => {
        for (const e of ds.getEntries()) {
          if (e.hadRecentInput) continue;
          w.__cls += e.value;
          w.__dich.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4) });
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    const t0 = Date.now();
    await page.goto(URL_, { waitUntil: "load", timeout: 120_000 });
    await page.waitForFunction(() => Boolean(window.skvSoi), null, { timeout: 120_000 }).catch(() => {});
    const tJs = Date.now() - t0;
    await page.waitForTimeout(2_000);
    const kq = await page.evaluate(() => ({ cls: +window.__cls.toFixed(4), dich: window.__dich.slice(0, 6) }));
    console.log(`${k.ten} lần ${lan}: CLS ${kq.cls} · khởi động hiệu ứng sau ${tJs} ms · ${JSON.stringify(kq.dich)}`);
    await ctx.close();
  }
}
await tr.close();
