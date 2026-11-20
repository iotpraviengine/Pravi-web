# Rà soát code Phase 4: Claude ↔ Codex (20/11/2026)

Codex (chỉ đọc, phiên `01a1f6a7-7e55-7bf2-b597-e6179d63f0e6`) rà độc lập code Phase 4 (trang chủ từng cảnh, form báo giá,
liên hệ, email thông báo, giới hạn tần suất, global có phiên bản). Claude dựng lại từng phát hiện kiểm được trên hệ thống thật
trước khi sửa. Năm lượt trao đổi; lượt 5 Codex kết luận **không còn mục chặn trước Phase 5**. Hồi quy:
`tests/e2e/bao-gia.spec.ts`, `tests/e2e/trang-chu.spec.ts`, `tests/unit/kiemSoDienThoai.test.ts`, đo CLS `scripts/do-cls.mjs`.

## Phát hiện và cách sửa

| Mã | Mức | Vấn đề | Sửa |
|---|---|---|---|
| P4-01 | HIGH | Số điện thoại khách trong tiêu đề thư và log | Tiêu đề `[Báo giá #id] loại`; log và `loiCuoi` chỉ lưu mã lỗi |
| P4-02/17 | HIGH | Gửi email không nguyên tử; hạn 90 s chỉ thôi chờ, phiên SMTP cũ vẫn giao thư | Nhận việc bằng UPDATE + token `email_khoa`; mọi câu ghi `WHERE email_khoa = token` và kiểm số hàng. Hạn tính từ lúc nhận khóa, AbortSignal hủy hẳn socket SMTP trước khi nhả khóa |
| P4-03/18 | HIGH | Lỗi kẹt 50 id đầu; backoff tràn kiểu integer ở lần thử 31 | Lùi 1, 2, 4… ≤ 60 phút (chặn số mũ trước khi ép kiểu); quét theo thời điểm đến hạn; nhận một phần → đã gửi + số người nhận lỗi |
| P4-04/19 | HIGH | Bộ đếm theo tiến trình; body stream đọc hết mới 413; DB lỗi vẫn cho qua | Bộ đếm chung trong Postgres (`dem_gui`, khóa tư vấn, `lock_timeout` 3 s); đếm byte khi đọc, vượt 8 KB → hủy stream; bộ đếm lỗi → 503 kèm hotline, không lưu |
| P4-05 | MEDIUM | CSV công thức | Bỏ ký tự điều khiển, `'` trước `= + - @` (kể cả sau khoảng trắng) |
| P4-06 | MEDIUM | Mảng được nhận; media type lạ đọc như form | Giữ kiểu JSON; tham số form lặp → 422; chỉ JSON và `x-www-form-urlencoded`, còn lại 415 |
| P4-07 | MEDIUM | Cấu hình thử lọt lên production | Nhịp quét kẹp 5 s–1 giờ; SMTP loopback bị từ chối ở `SITE_ENV=chinh`; `.dockerignore` loại `.env*` |
| P4-08/22 | HIGH | Global chưa có lịch sử, tác giả; migration chạy validator mới trên dữ liệu cũ | `versions` + `nguoiSua` (hook, khách không đọc); khôi phục ghi người khôi phục (beforeOperation + afterChange cùng transaction); migration chụp phiên bản gốc bằng SQL, kể cả mảng con |
| P4-09 | MEDIUM | `down` xóa bảng trước khóa ngoại | Mọi `down` dùng `IF EXISTS`; up → down → up trên DB trống |
| P4-10 | HIGH | Hydration lỗi thì `.rv` ẩn mãi | Script `<head>` bật `js` (CLS 4G = 0) + giám sát: lỗi tải chunk, `load + 8 s`, hạn tuyệt đối 15 s → bản tĩnh, không bật lại muộn |
| P4-11/20 | MEDIUM | Nhận WebGL1; canvas 3D đo khi đang ẩn | Chỉ WebGL2; đo vùng chứa trước khung đầu; mất context hoặc lỗi tải mô-đun → giữ 2D |
| P4-12/21 | HIGH | Chuyển động không dừng được; dừng làm mất chữ sân khấu, xung SVG vẫn chạy | Một trạng thái dừng chung; khi dừng vẽ khung tĩnh, chữ và CTA vẫn hiện; selector dừng xung đặc hiệu hơn; video chạy tiếp nếu trong khung; nhãn theo hành động |
| P4-13 | MEDIUM | Canvas vẽ cứng hotline; form trang chủ thiếu tóm tắt lỗi | Đọc `data-hotline` từ LienHe (test bọc `fillText` với số khác mặc định); tóm tắt lỗi có liên kết và focus |
| P4-14 | MEDIUM | Skip link, thanh gọi ẩn vẫn nhận Tab, vùng chạm 40 px | Skip link hiện khi focus; `inert`; nút và menu ngang ≥ 44 px |
| P4-15 | HIGH | Link tới 404; CTA mất khi xóa URL CMS; query lạ lọt ra href | Chỉ hiện link khi đích sống (URL hiệu lực, chuẩn hóa như proxy); href dựng lại chuẩn, bỏ query |
| P4-16/23 | HIGH | Test tự chạy SQL thay worker thật; test có thể ghi nhầm DB | Ca khóa, hủy SMTP, backoff đi qua worker thật với nhịp ghim; trước khi ghi, kiểm `sid` phiên vừa tạo có trong DB của test (lệch → dừng); chỉ chạy trên localhost; phục hồi toàn bộ global sau test |

## Quyết định Claude đề xuất, Codex đồng ý

1. Trang chủ giữ đúng 4 ô sản phẩm (validate ở CMS); lỗi bất kỳ → bản tĩnh đầy đủ.
2. Nút dừng hiệu ứng chung (giữ hành vi bản duyệt, đáp ứng WCAG 2.2.2 bằng cơ chế tạm dừng).
3. Khởi động lại container giữa lúc gửi email: nghiệm thu thật ở T075; trên máy kiểm cơ chế khóa hết hạn và token.
4. Caddy máy tính tin X-Forwarded-For mạng riêng (chỉ để test nhiều IP); VPS chỉ tin Cloudflare, T088 phải xác nhận.

## Rủi ro còn lại (đã chấp nhận, ghi ở docs/van-hanh-vps.md)

- Bảo đảm ít nhất một lần: SMTP nhận xong DATA mà mất "250" → lượt thử lại gửi trùng (cùng `Message-ID`).
- Nhận một phần: người nhận bị từ chối không được thử lại (SKV chỉ cần ít nhất một hộp thư nhận).
- Bộ test có ghi dữ liệu: chỉ chạy trên DB thử của máy; bước đăng nhập tự tạo phiên.
- T075 (restart container thật), T088 (Caddy VPS, origin chỉ nhận qua đường tin cậy) là bước nghiệm thu triển khai.

## Sự cố trong lúc rà soát

10:12 ngày 20/11 công cụ dọn dẹp Windows xóa vĩnh viễn thư mục Downloads (gồm dự án). Khôi phục từ bản lưu Windows
19/11 12:03; nhánh đưa về `7cd55f3` (git objects còn đủ); các sửa đổi chưa commit được phát lại đúng thứ tự từ nhật ký phiên
Claude; `node_modules` cài lại; 53 PDF tải lại (SHA-256 khớp 53/53); danh mục URL và báo cáo nhập sinh lại. Kiểm lại sau
khôi phục: 90 unit, 127 E2E đạt, quét 883/883, CLS 4G = 0. Nên giữ dự án ngoài thư mục Downloads.
