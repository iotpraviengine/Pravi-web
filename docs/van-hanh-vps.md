# Vận hành trên VPS

Tài liệu dần đủ ở các bước triển khai (T074–T077, T088). Phần dưới viết ở Phase 4.

## Email thông báo yêu cầu báo giá (T053)

- **Lưu trước, gửi sau.** `/api/bao-gia` lưu yêu cầu vào `yeu-cau-bao-gia` rồi mới gửi email (chạy nền ngay sau khi lưu).
  Email lỗi không làm hỏng phản hồi 200 cho khách.
- **Tác vụ quét** chạy trong tiến trình máy chủ Next (`src/instrumentation.ts`), mỗi phút một lượt
  (`NHIP_QUET_EMAIL_MS`, mặc định 60000; tắt bằng `TAT_QUET_EMAIL=1`). Chọn cách này thay cho Payload jobs `autoRun` vì
  không cần thêm bảng hàng đợi, và việc nhận gửi đã nguyên tử ở DB nên chạy nhiều tiến trình vẫn an toàn.
- **Nhận việc nguyên tử:** một câu `UPDATE … SET email_dang_gui_den = now() + 2 phút WHERE … chưa gửi AND (khóa trống OR đã
  hết hạn) RETURNING id`. Tiến trình nào cập nhật được thì gửi. Khóa tự hết hạn sau 2 phút, tách khỏi nhịp quét, nên việc
  của tiến trình đã chết được nhận lại ở lượt quét sau khi hết hạn.
- **Bảo đảm ít nhất một lần.** Nếu SMTP đã nhận thư mà tiến trình chết trước khi ghi `daGui`, thư có thể bị **gửi trùng**.
  Mỗi thư mang `Message-ID: <bao-gia-<id>@skv.lighting>` cố định theo yêu cầu, nên hộp thư gộp luồng và nhận ra bản trùng.
  **Không bao giờ mất yêu cầu** (yêu cầu nằm trong DB trước khi gửi).
- **Theo dõi:** trong `/admin` → Yêu cầu báo giá, nhóm "Thông báo email" của từng bản ghi có `daGui`, `lanThu`, `loiCuoi`.
  Nhiều bản ghi `daGui = false` có `loiCuoi` → kiểm SMTP. Người nhận sửa ở `/admin` → Cấu hình (chỉ quản trị, có nhật ký).
- **Biến môi trường:** `SMTP_HOST`, `SMTP_PORT` (465 = TLS), `SMTP_USER`, `SMTP_PASS` (App Password, chỉ đặt trong `.env`
  thật trên VPS, không gửi qua chat), `SMTP_FROM`. **Không** đưa `.env.production.local` của máy (hộp thư giả 127.0.0.1:2525
  cho test) lên VPS.

## Giới hạn tần suất form (T051)

- 5 lần / 10 phút theo IP, đếm trong bộ nhớ tiến trình (một container).
- Production: đặt `TIN_CLOUDFLARE=1` **chỉ khi** Caddy đã giới hạn nhận kết nối từ dải IP Cloudflare (T088) — lúc đó mới
  tin `CF-Connecting-IP`. Next không được mở cổng ra ngoài (chỉ Caddy gọi tới), vì `X-Forwarded-For` do Caddy đặt được dùng
  khi không tin Cloudflare.
