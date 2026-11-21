# Chạy web SKV trên máy như website thật

Bản này dùng đúng ảnh Docker sẽ lên VPS, Caddy phục vụ ảnh y như trên VPS, dữ liệu sạch từ DB phát hành (không có dữ liệu
thử). Không gửi email, không đụng VPS, không đụng môi trường thử ở cổng 8080.

| Việc | Làm gì |
|---|---|
| Bật | Mở Docker Desktop (đợi "running"), bấm đúp `CHAY-WEB-LOCAL.bat` ở thư mục `thu-speckit`. Trình duyệt tự mở http://localhost:8090 |
| Tạo tài khoản quản trị (lần đầu) | Bấm đúp `TAO-QUAN-TRI-LOCAL.bat`, gõ email, họ tên, mật khẩu (≥ 12 ký tự, gõ ẩn). Đăng nhập http://localhost:8090/admin |
| Tắt | Bấm đúp `TAT-WEB-LOCAL.bat` (giữ nguyên dữ liệu đã sửa) |
| Nạp lại dữ liệu sạch | Chạy `CHAY-WEB-LOCAL.bat naplai` trong cửa sổ lệnh — DB cũ được giữ một bản ở `docker\local\sao-luu\` trước khi xoá |

- Yêu cầu báo giá gửi từ form nằm trong `/admin` → Yêu cầu báo giá (không có email).
- Ảnh tải lên trong trang quản trị lưu ở `docker\local\media\`.
- Trang có `noindex` (bản thử), địa chỉ trong sitemap là `http://localhost:8090`.
- Cập nhật lên code hoặc dữ liệu mới: Claude chạy `bash scripts/dung-db-phat-hanh.sh` (dữ liệu) và
  `bash scripts/dong-anh-docker.sh local` (code); lần bấm `CHAY-WEB-LOCAL.bat` sau tự dùng ảnh mới nhất.
