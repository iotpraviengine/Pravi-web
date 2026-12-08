# Vận hành trên VPS

Tài liệu dần đủ ở các bước triển khai (T074–T077, T088). Phần dưới viết ở Phase 4.

## Email thông báo yêu cầu báo giá (T053)

- **Lưu trước, gửi sau.** `/api/bao-gia` lưu yêu cầu vào `yeu-cau-bao-gia` rồi mới gửi email (chạy nền ngay sau khi lưu).
  Email lỗi không làm hỏng phản hồi 200 cho khách.
- **Tác vụ quét** chạy trong tiến trình máy chủ Next (`src/instrumentation.ts`), mỗi phút một lượt
  (`NHIP_QUET_EMAIL_MS`, mặc định 60000; tắt bằng `TAT_QUET_EMAIL=1`). Chọn cách này thay cho Payload jobs `autoRun` vì
  không cần thêm bảng hàng đợi, và việc nhận gửi đã nguyên tử ở DB nên chạy nhiều tiến trình vẫn an toàn.
- **Nhận việc nguyên tử:** một câu `UPDATE … SET email_dang_gui_den = now() + 2 phút, email_khoa = <token> WHERE … chưa gửi
  AND (khóa trống OR đã hết hạn) AND đã đến hạn thử RETURNING id`. Tiến trình nào cập nhật được thì gửi. Mọi lần ghi kết quả
  đều `WHERE email_khoa = <token>` và kiểm số hàng cập nhật — tiến trình đã mất khóa không ghi đè kết quả mới (log
  `MAT_KHOA_SAU_KHI_GUI`). Một lần gửi có hạn tổng 90 giây **tính từ lúc nhận khóa** (< hạn khóa 2 phút); hết hạn thì
  **hủy hẳn phiên SMTP** (AbortSignal, đóng socket) rồi mới ghi lỗi và nhả khóa, nên không còn phiên cũ nào giao thư song
  song với lượt thử lại. Khóa tự hết hạn sau 2 phút, nên việc của tiến trình đã chết được nhận lại.
- **Lỗi thì lùi dần:** `email_thu_tiep_luc` = 1, 2, 4, 8… phút (tối đa 60; số mũ chặn ở 6 nên số lần thử lớn không tràn
  số) theo số lần thử; ghi lịch thất bại → log `GHI_LICH_THU_LAI_LOI`; quét theo thời điểm đến hạn nên
  yêu cầu lỗi dai dẳng không chặn yêu cầu mới. Lỗi lưu dạng mã (vd `ECONNREFUSED`), không lưu thông điệp.
- **Nhận một phần:** SMTP nhận được ít nhất một người nhận → đánh dấu đã gửi, ghi số người nhận bị từ chối
  (`nguoiNhanLoi`) để kiểm danh sách nhận ở Cấu hình.
- **Tiêu đề thư** dùng mã yêu cầu (`[Báo giá #123] Hội trường`), không có số điện thoại; số điện thoại chỉ trong thân thư.
- **Bảo đảm ít nhất một lần.** Nếu SMTP đã nhận thư mà tiến trình chết trước khi ghi `daGui`, thư có thể bị **gửi trùng**.
  Mỗi thư mang `Message-ID: <bao-gia-<id>@skv.lighting>` cố định theo yêu cầu, nên hộp thư gộp luồng và nhận ra bản trùng.
  **Không bao giờ mất yêu cầu** (yêu cầu nằm trong DB trước khi gửi).
  Trùng cũng có thể xảy ra khi tiến trình VẪN SỐNG: SMTP đã nhận xong dữ liệu thư (sau dấu kết thúc DATA) nhưng câu trả lời
  "250 OK" bị mất hoặc tới sau hạn 90 giây → tiến trình coi là lỗi, lượt thử lại gửi lần nữa. Hủy phiên chỉ chặn được thư
  CHƯA gửi xong dữ liệu. Người nhận thấy hai thư cùng `Message-ID`/tiêu đề `[Báo giá #id]` → xử lý một lần.
- **Theo dõi:** trong `/admin` → Yêu cầu báo giá, nhóm "Thông báo email" của từng bản ghi có `daGui`, `lanThu`, `loiCuoi`.
  Nhiều bản ghi `daGui = false` có `loiCuoi` → kiểm SMTP. Người nhận sửa ở `/admin` → Cấu hình (chỉ quản trị, có nhật ký).
- **Biến môi trường:** `SMTP_HOST`, `SMTP_PORT` (465 = TLS), `SMTP_USER`, `SMTP_PASS` (App Password, chỉ đặt trong `.env`
  thật trên VPS, không gửi qua chat), `SMTP_FROM`. **Không** đưa `.env.production.local` của máy (hộp thư giả 127.0.0.1:2525
  cho test) lên VPS — `.dockerignore` loại mọi `.env*` (trừ `.env.example`) khỏi bản đóng gói. Ở `SITE_ENV=chinh` máy chủ từ
  chối SMTP loopback; `SMTP_KHONG_TLS` chỉ có tác dụng với loopback.
- **Nghiệm thu trên VPS (T075):** gửi một yêu cầu khi SMTP tạm sai cấu hình → `docker compose restart web` giữa chừng → sửa
  SMTP → yêu cầu vẫn còn trong `/admin` và thư tới sau lượt quét đến hạn (có thể trùng nếu SMTP đã nhận trước khi DB ghi).
  Trên máy tính chỉ kiểm được cơ chế tương đương (khóa hết hạn → nhận lại) — tests/e2e/bao-gia.spec.ts.

## Giới hạn tần suất form (T051)

- 5 lần / 10 phút theo IP, bộ đếm dùng chung trong Postgres (bảng `dem_gui`, khóa tư vấn theo IP) — đúng cả khi chạy nhiều
  tiến trình. Kiểm TRƯỚC khi đọc body (body lỗi cũng tính lượt). Body đếm byte trong lúc đọc, quá 8 KB → hủy stream, 413.
  Chỉ nhận `application/json` và `application/x-www-form-urlencoded` (loại khác → 415).
- **Bộ đếm lỗi thì không nhận:** DB nghẽn/lỗi (chờ khóa quá 3 giây) → 503 "thử lại sau ít phút hoặc gọi <hotline>", không lưu.
  Nhiều 503 trong log `[bao-gia] bộ đếm tần suất lỗi` → kiểm Postgres. Dọn hàng cũ chạy ngoài giao dịch phục vụ form. Caddy VPS nên đặt thêm
  `request_body { max_size 16KB }` cho `/api/bao-gia` (T088).
- Production: đặt `TIN_CLOUDFLARE=1` **chỉ khi** Caddy đã giới hạn nhận kết nối từ dải IP Cloudflare (T088) — lúc đó mới
  tin `CF-Connecting-IP`. Next không được mở cổng ra ngoài (chỉ Caddy gọi tới), vì `X-Forwarded-For` do Caddy đặt được dùng
  khi không tin Cloudflare.

## Lịch sử phiên bản Trang chủ / Liên hệ (Codex P4-08)

- Mỗi lần lưu tạo một phiên bản (giữ 50 bản gần nhất), ghi **người sửa** (`nguoiSua`, do máy chủ đặt — client không giả được)
  và thời điểm. Khôi phục ở `/admin` → global → thẻ Phiên bản. Khách không đọc được lịch sử và người sửa.
- Migration `20261120_023606_nguoi_sua_global` chụp **phiên bản gốc** (người sửa trống = hệ thống) của dữ liệu đang có, để
  khôi phục được cấu hình trước lần sửa đầu tiên. Trên VPS: chạy migration TRƯỚC khi cho nhân viên sửa.

## Ảnh Docker và bộ chạy trên VPS (T088, T089 — chuẩn bị 21/11, CHƯA triển khai)

- **Build trên máy tính, không build trên VPS** (4 GB RAM đang chạy WordPress): `bash scripts/dong-anh-docker.sh thu`
  ra hai ảnh `skv/web-gd2:<commit>-thu` (Next standalone, ~chạy) và `skv/web-gd2-migrate:<commit>-thu` (đủ CLI Payload,
  chỉ để `payload migrate`). Build đọc DB thử của máy qua BuildKit secret (vài trang ISR được dựng sẵn, tự làm mới sau 1 phút).
  `NEXT_PUBLIC_SITE_URL` và `SITE_ENV` nhúng lúc build → môi trường thử và chính thức là hai lần build.
- **Đưa lên VPS:** `docker save … | zstd | ssh … docker load` (Dockerfile ghi lệnh). Không đẩy lên registry công khai.
- **`docker/vps/compose.yml`** (thư mục `/srv/skv-gd2`): `postgres` (giới hạn 640 MB) + `web` (1 GB, Node heap 768 MB) +
  `migrate` (profile tools). Không có Caddy riêng: `web` nối vào mạng `skv_default` của bộ WordPress, Caddy ở đó proxy tới
  `web-gd2:3000`. `TIN_CLOUDFLARE=1` vì Caddy chỉ nhận kết nối từ dải IP Cloudflare.
- **`docker/vps/Caddyfile`**: khối `(skv_gd2)` + site `moi.skv.lighting` (noindex, chỉ qua Cloudflare, chỗ đặt mật khẩu).
  Ngày chuyển đổi `import skv_site` → `import skv_gd2` trong khối `skv.lighting` (phải dời snippet `(skv_gd2)` lên trước khối
  đó — `scripts/caddy-ngay-chuyen.sh`, `docs/ngay-chuyen.md`); quay lui đổi ngược.
- **Sao lưu** `docker/vps/sao-luu.sh` lúc 2:40 (giữa CSDL WordPress 2:30 và đẩy Drive 3:00), khôi phục theo `docs/khoi-phuc.md`.
- **Còn phải đo (T090) trước khi chép dữ liệu:** đỉnh RAM khi tối ưu ảnh lạnh, nhập, sao lưu, với WordPress vẫn chạy song song.
