# Cổng kỹ thuật T009 — kết quả

Ngày 19/11/2026, trên máy tính: Windows 11, Docker Desktop 29.9.3 (Postgres 17-alpine, Caddy 2-alpine), **Node 24.22.1**
(thấp hơn yêu cầu 24.22.3 của Payload — chạy được, có cảnh báo; cần chạy lại cổng sau khi cập nhật Node), Next 16.4.6,
Payload 3.94.0, `next build` + `next start` (production), mọi phép thử đi qua Caddy `http://localhost:8080`.

## Kết luận: ĐẠT — được sang Phase 2

| Điều kiện (quickstart 1) | Kết quả |
|---|---|
| Migration trên DB trống (`payload migrate:create` → `payload migrate`) | ✓ 9 bảng, 90 ms |
| Dữ liệu thử nạp lại không trùng (`npm run fixture:cong`) | ✓ |
| `/` 200, slug một tầng `/trang-thu/` 200, nhiều tầng `/ve-skv/tuyen-dung/` 200 | ✓ |
| Chữ hoa / thiếu "/" → **một** 301 tới URL chuẩn, đích trả 200 | ✓ `/Trang-Thu`, `/trang-thu`, `/VE-SKV/Tuyen-Dung` |
| Chuyển hướng thử → một 301, giữ `?utm_` | ✓ `/Trang-Cu?utm_source=fb` → `/trang-thu/?utm_source=fb` |
| `?utm_` trên URL chuẩn → 200 (không chuyển hướng) | ✓ |
| Bài đã gỡ hẳn → **410** | ✓ |
| URL không có → **404 thật** (mã HTTP, không phải trang 200) | ✓ |
| Thẻ `robots noindex` ở môi trường thử, `skv:id` trên trang | ✓ |
| `/admin` đăng nhập được, bảng điều khiển tiếng Việt hiện thẻ bộ sưu tập | ✓ (ảnh `du-lieu/bao-cao/cong-ky-thuat-admin.png`) |
| REST Payload (`/api/cong-thu`, `/api/nguoi-dung/login`, `/me`); đăng nhập sai → 401 | ✓ |
| POST `/api/bao-gia` (route thử) | ✓ |
| Lỗi máy chủ trong log | Không có |

Bài kiểm lặp lại được: `npx playwright test tests/e2e/cong-ky-thuat.spec.ts --project=may-tinh` (3/3 đạt).

## Phát hiện và quyết định

1. **Biến cấp module trong Proxy giữ được giữa các yêu cầu** trên `next start` (header `x-skv-proxy` cho thấy cùng tiến
   trình, chỉ nạp bảng 1 lần cho mọi yêu cầu). → Chọn **phương án A** (bản chụp trong proxy, nạp từ route nội bộ
   `/api/noi-bo/bang-url`, làm mới 30 giây). Vẫn giữ kiểm hai tiến trình ở T020 vì production có thể chạy nhiều tiến trình.
2. **`NextResponse.rewrite(url, { status })` không giữ mã trạng thái** (ra 200). → Proxy tự trả HTML trang "không tìm thấy"
   (lấy một lần từ `/khong-tim-thay/`) kèm mã 404/410 và `X-Robots-Tag: noindex`.
3. **Với `cacheComponents`, `notFound()` trong trang ra 200** (tài liệu Next xác nhận) → mã 404 quyết ở proxy, như trên.
4. **Bảng điều khiển trống nếu chưa sinh import map.** Payload 3.94 cần `npm run generate:importmap` mỗi khi thêm thành
   phần quản trị → đã gộp vào lệnh `build`.
5. URL có `%` hỏng (ví dụ `/%E0%A4%A`) bị Next trả 400 trước khi tới proxy — chấp nhận được.
6. Tuyến cố định chưa dựng (ví dụ `/lien-he/`) hiện vẫn ra 200 + noindex qua tuyến bắt tất cả; T013/T021 chỉ đưa vào danh
   sách tuyến cố định những tuyến đã có trang.

## Chưa thử ở cổng này

- `partialPrefetching: true` (Next khuyên bật cùng `cacheComponents`) — để lại khi dựng trang công khai thật (US2).
- Chạy lại toàn bộ trên Node ≥ 24.22.3 sau khi cập nhật.

## Chạy lại trên Node 24.22.3 (19/11, chiều)

Sau khi người dùng cập nhật Node lên **24.22.3** (đúng yêu cầu Payload 3.94.0): không còn cảnh báo EBADENGINE; dựng lại DB thử từ trống, áp 3 migration (khởi tạo + 2 gia tăng), nạp dữ liệu thử; `next build` + `next start`. Kết quả: **42/42 bài đơn vị, 19/19 bài đầu-cuối đạt** (gồm cổng kỹ thuật, vòng đời URL, ghi đồng thời, 13 ca hồi quy rà soát Codex), log máy chủ không lỗi. Cổng kỹ thuật **ĐẠT trên Node được hỗ trợ**.
