# 0001 — SC-003 đo bằng Core Web Vitals người dùng thật, không bằng Lighthouse 4G chậm

Ngày: 08/12/2026 · Người quyết: người dùng (chọn "Core Web Vitals thực" sau báo cáo T087)

## Bối cảnh

SC-003 (và hiến pháp V): nội dung chính hiện dưới 2,5 s trên điện thoại 4G, CLS < 0,1. T087 đo bằng Lighthouse điện thoại
"4G chậm" (1,6 Mbit/s, RTT 150 ms). Đo 08/12 trên moi.skv.lighting trước và sau khi tối ưu (`.scratch/lighthouse-08-12/bao-cao.md`):

- Chế độ mô phỏng (Lantern) dao động ±2 s giữa các đợt cho cùng một trang, và phạt trang tải nhanh: khi lần tải thật xong sớm,
  ảnh tải lười về kịp trước LCP và bị tính vào băng thông mô phỏng (máy khói: LCP thật 1,50 → 0,88 s nhưng mô phỏng 3,35 → 5,43 s).
- Chế độ giới hạn mạng thật (devtools, RTT ~560 ms): riêng kết nối + byte đầu ~2,2 s, cả trang chỉ có chữ cũng 3,4–3,8 s.
- Mức sàn của trang có ảnh LCP với JS lõi Next/React (~150 KB) ≈ 2,5–2,8 s mô phỏng.

## Quyết định

- Ngưỡng đạt SC-003: Core Web Vitals người dùng thật trên điện thoại — LCP p75 < 2,5 s, CLS p75 < 0,1 — cho trang chủ và
  nhóm URL sản phẩm, chu kỳ 28 ngày sau ngày chuyển, đọc ở Search Console (CrUX). Không đủ dữ liệu thì dùng Cloudflare Web
  Analytics (đã bật beacon trên moi). Kiểm ở T097.
- Lighthouse (`lighthouserc.json`, `lighthouserc.moi.json`, 12 trang) giữ làm công cụ dò hồi quy: so byte tải sớm, TTFB, CLS,
  phần tử LCP giữa các bản. Đo local phải qua HTTPS/HTTP2 (Caddy local HTTP/1.1 làm LCP cao giả 1–1,5 s).

## Hệ quả

- Trước ngày chuyển không có số chốt SC-003 (moi có `noindex`, không có lưu lượng thật).
- Nếu sau 28 ngày nhóm nào chưa đạt: việc tối ưu tiếp đã liệt kê sẵn (webp cho ảnh uploads 2026, tắt script Cloudflare không
  cần, nâng `cacheMaxMemorySize`).
