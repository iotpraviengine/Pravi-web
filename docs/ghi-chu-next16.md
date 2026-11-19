# Ghi chú Next 16 (T001)

Đọc từ `node_modules/next/dist/docs/` của bản đang cài (16.4.2) ngày 19/11/2026. Chỉ ghi điểm ảnh hưởng tới thiết kế
trong `specs/001-web-skv-giai-doan-2`. Bản sẽ nâng (≥ 16.4.5) phải đọc lại các mục này ở T003.

## Proxy (`src/proxy.ts`)

- Next 16 gọi là Proxy (trước là Middleware), file `proxy.ts`, hàm `proxy()`. Mặc định chạy **runtime Node.js**; không
  được khai `runtime` trong file Proxy (`03-file-conventions/proxy.md` mục Runtime).
- Thứ tự: `headers` → `redirects` trong next.config → **Proxy** → tệp tĩnh → route.
- **Cảnh báo quan trọng** (proxy.md dòng 19): Proxy được thiết kế để chạy tách khỏi phần dựng trang, "không nên dựa vào
  module dùng chung hay biến toàn cục". → Thiết kế "bản chụp bảng URL trong bộ nhớ của proxy" (research 4, T020) **chưa
  chắc giữ được giữa các yêu cầu**. Phải kiểm ở T009 trên `next start`:
  1. Biến cấp module trong `proxy.ts` có còn giá trị giữa hai yêu cầu không (đếm số lần nạp).
  2. Nếu không: phương án B — proxy gọi `fetch` tới route nội bộ `/api/noi-bo/tra-url?k=...` (route handler giữ bản
     chụp trong bộ nhớ của server), đo độ trễ thêm; phương án C — Caddy đọc bản xuất `chuyen-huong.map` (sinh sau mỗi giao
     dịch đổi URL) và tự trả 301, proxy chỉ xử lý chuẩn hóa.
- Matcher phải loại `_next/static`, `_next/image`, tệp có đuôi, `/admin`, `/api`. `_next/data` vẫn gọi Proxy dù loại trừ.
- Yêu cầu RSC (điều hướng phía trình duyệt) đi qua Proxy với URL đã chuẩn hóa; Next bỏ các header Flight khỏi `request`.

## Dấu "/" cuối

- `trailingSlash: true`: `/about` → **308** tới `/about/` (không phải 301).
- `skipTrailingSlashRedirect: true`: tắt tự chuyển, cả `/about` và `/about/` trả 200 — phải tự xử lý trong Proxy.
- **Bẫy**: khi `trailingSlash: true`, Next **thêm "/" vào pathname trước khi Proxy chạy** (bảng trong
  `skipProxyUrlNormalize.md`). Proxy khi đó không biết URL gốc có "/" hay không → không tự 301 được.
  → Cần thêm `skipProxyUrlNormalize: true` để Proxy thấy URL gốc. Hệ quả: Proxy nhận cả URL nội bộ của điều hướng phía
  trình duyệt (tham số `_rsc`, header `rsc`, `next-router-*`) → Proxy phải **cho qua** các yêu cầu này (có header `rsc`
  hoặc `next-router-prefetch`) và chỉ chuyển hướng yêu cầu tải trang đầy đủ. `NextResponse.redirect()` khi đó gửi
  `Location` đúng như viết, giữ "/" cuối.
- Đoạn cuối chứa dấu chấm (`/gcc.git/`) bị coi là tệp, Next bỏ "/" — kiểm có slug WordPress nào chứa dấu chấm không (T028).
- Cấu hình dự kiến cho T008, kiểm ở T009:

  ```ts
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  skipProxyUrlNormalize: true,
  ```

## Mã 301

- `redirect()` = 307, `permanentRedirect()` = 308 trong Server Component — **không** ra 301. Hiến pháp yêu cầu 301 →
  chuyển hướng chỉ làm ở Proxy (`NextResponse.redirect(url, 301)`), route handler (`new Response(null, {status: 301})`)
  hoặc Caddy. Trang `[...duongdan]` không tự chuyển hướng.

## 404 thật với `cacheComponents`

- `notFound()` gọi **trước** khi stream bắt đầu → mã 404. Gọi bên trong `<Suspense>` sau khi đã stream → giữ **200** và
  Next thêm `noindex` (`04-functions/not-found.md` dòng 193–195).
- → `[...duongdan]/page.tsx` tra bảng Đường dẫn ở cấp trang, trước mọi `<Suspense>`; không đặt `loading.tsx` ở trên tuyến
  này. Hoặc kiểm tồn tại ngay trong Proxy (tài liệu gợi ý cách này cho kiểm theo từng yêu cầu).

## Route group

- `(site)` và `(payload)` không tạo tiền tố URL. Hai group có `layout.tsx` gốc riêng là hợp lệ (mỗi cái có `<html>` riêng);
  điều hướng giữa hai layout gốc tải lại toàn trang — chấp nhận được vì `/admin` tách biệt.

## Việc cho T009 (thêm vào cổng kỹ thuật)

1. Biến module trong Proxy có giữ giữa các yêu cầu trên `next start` không → chọn phương án A/B/C cho bảng URL.
2. `/Slug-Hoa` (không "/") → đúng **một** 301 tới `/slug-hoa/` với ba cờ ở trên; điều hướng `<Link>` trong trang vẫn chạy.
3. URL bịa → mã 404 thật.

## Cảnh báo khi build (T008)

- Next 16.4.6 cảnh báo: bật `cacheComponents` mà chưa khai `partialPrefetching`. Tài liệu khuyên dự án mới bật cả hai. Chưa bật vì chưa biết Payload admin có chạy ổn với Partial Prefetching không → thử ở T009 (bật `partialPrefetching: true`, kiểm `/admin` và điều hướng trang công khai).

## 404 thật phải quyết ở Proxy (đọc thêm khi chuẩn bị T009)

- `loading.md` mục Status codes: với Cache Components, phần khung trang được gửi trước nên phản hồi bắt đầu bằng **200**;
  kiểm tra trong trang lúc chạy (kể cả `instant = false`) vẫn giữ 200, Next chỉ thêm `noindex`. Tài liệu gợi ý kiểm slug
  **trong Proxy** rồi viết lại sang trang không tìm thấy hoặc trả 404 ngay.
- → Proxy phải có bảng URL cho cả 301 lẫn 404/410. Bản thử ở T009: proxy lấy bảng từ route nội bộ `/api/noi-bo/bang-url`
  (route handler giữ bản chụp 30 giây), proxy giữ bản sao trong biến module và báo số lần nạp ở header `x-skv-proxy`
  để đo xem biến module có còn giữa các yêu cầu không.
- Phương án dự phòng nếu không đạt: tắt `cacheComponents` (khi đó `notFound()` trước khi stream ra 404 như thường).
