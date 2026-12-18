# Việc còn lại để web mới thay skv.lighting

Khảo sát ngày 18/12/2026 trên moi.skv.lighting (bản `9bc56dc-thu`) và VPS. Chỉ đọc, không đổi gì trên web.
Cách chuyển từng bước đã viết và diễn tập ngày 08/12: `docs/ngay-chuyen.md`.

**Tóm tắt.** Web không còn lỗi lớn. Sao lưu tự động đã chạy hằng đêm từ tháng 11, lỗi không đáng kể. Logo cũ trên ảnh đã xử lý.
Phần ảnh còn khoảng 9–10 giờ làm. Đề xuất lên thật **tối thứ Năm 24/12/2026, từ 19:00**.
Dự phòng: tối thứ Bảy 26/12.

## 1. Ảnh

Đo 1.507 trang trong sitemap của moi. Với mỗi trang lấy ảnh chính (ảnh hiện khi chia sẻ, cũng là ảnh thẻ) rồi đo tỷ lệ,
nền, độ sáng, kích thước và độ nét.

| Việc | Tình trạng (đếm thật) | Cần làm | Ước tính |
|---|---|---|---|
| Logo và chữ SKV cũ trên ảnh bài viết, dự án, giải pháp | **Xong.** 1.252 ảnh đã xóa, lên moi ngày 12/12. Lấy ngẫu nhiên 40 ảnh: cả 40 khớp bản sạch | Xóa cache Cloudflare một lần (đã có trong bước 9 ngày chuyển) | 0 |
| Ảnh có logo SKV nằm trong thiết kế (thẻ nhân sự, phông sự kiện) | 32 ảnh để nguyên có chủ đích | Mạnh xem danh sách, chọn giữ hay thay | 0,5 giờ |
| Ảnh chính sản phẩm (536) | Tất cả vuông 800×800, không thiếu, không mờ. 527 ảnh theo mẫu khung cam. **9 ảnh lệch mẫu** (bộ đèn chiếu logo/gobo, GOB screen, DJPOWER DSK-2000) | Làm lại 9 ảnh theo mẫu khung cam | 2 giờ |
| Dòng chữ "SKV Lighting & Effect" còn trên ảnh sản phẩm | Ngày 05/12 chỉ thay logo, chưa xóa dòng chữ. Trong ảnh mẫu thấy vài ảnh còn chữ, chưa đếm hết | Chạy công cụ xóa chữ đã dùng ngày 12/12 cho ảnh sản phẩm, xem lại tay | 3 giờ |
| Ảnh dự án (21 dự án đang công khai) | 13 ảnh đúng 16:9; **8 ảnh lệch** (4:3, 3:2). 17/21 ảnh rộng dưới 1.200 px | Cắt lại 8 ảnh về 16:9 từ ảnh gốc, cần ảnh rộng hơn thì lấy ở bộ ảnh công trình | 1,5 giờ |
| Ảnh bài tin tức (858) | 605 ảnh 16:9. **253 ảnh lệch** (80 ảnh 3:2, 69 ảnh 4:3, 20 ảnh vuông, 84 ảnh tỷ lệ khác). 84 ảnh rộng dưới 800 px (22 ảnh dưới 600 px). 288 ảnh tối (ảnh sự kiện) | Giữ cách hiện tại (hiện nguyên ảnh, nền mờ hai bên). Chỉ làm lại ảnh ở các bài đứng đầu trang Tin tức | 2 giờ (khoảng 20 bài đầu) |
| Ảnh chia sẻ của trang nhóm và trang hub | 80 trang hub và 28 trang khác dùng chung ảnh trang chủ | Mỗi trang nhóm dùng ảnh riêng của nhóm | 1,5 giờ |
| **Cộng** | | | **khoảng 10 giờ** |

Muốn đủ 16:9 kín khung cho cả 253 ảnh tin thì cộng thêm khoảng 6 giờ: cắt tự động, rồi xem lại từng ảnh.

## 2. Sao lưu

| Việc | Tình trạng | Cần làm | Ước tính |
|---|---|---|---|
| Sao lưu tự động hằng ngày | **Có.** 02:40 mỗi đêm sao lưu CSDL web mới (16 MB). Log 7 đêm gần nhất không lỗi | — | 0 |
| Giữ bao lâu | VPS giữ 7 bản. Google Drive giữ 30 ngày CSDL, cộng ảnh tải lên (bản mới nhất + 30 ngày bản cũ) và bộ cài | Ngày chuyển giữ thêm 3 bản tay (WordPress, web mới, Caddy) trong 8 tuần, đã có trong bước 2 | 0 |
| Để ngoài VPS | **Có.** Google Drive `SKV-VPS-saoluu/gd2`, đẩy lúc 03:00 mỗi đêm. Đêm 18/12 báo "gói lỗi: 0", 237 tệp, 10,67 GB | — | 0 |
| Đã thử khôi phục | CSDL thử ngày 21/11 (web chạy lại sau 1 phút 50 giây, số bản ghi khớp). **Chưa thử khôi phục ảnh tải lên `/media`** | Thử lại một lần với bản đêm mới nhất, gồm cả CSDL và `/media`, trên máy, không đụng VPS | 1,5 giờ |
| Mật khẩu `.env` (CSDL, khóa phiên, SMTP) | Có chủ đích không đưa vào sao lưu | Mạnh giữ một bản trong trình quản lý mật khẩu hoặc giấy | 0,5 giờ |
| Bản dump tay trước mỗi lần đổi | Tích lại nhiều: thư mục backup có 122 tệp, 572 MB. Ổ VPS đã dùng 67% | Dọn, chỉ giữ 10 bản gần nhất (như lần dọn 08/12) | 0,5 giờ |
| So với bộ sao lưu của skv.lighting (18/11) | Cùng cách: WordPress 02:30, web mới 02:40, cùng đẩy Drive lúc 03:00, cùng log `/var/log/skv-sao-luu.log` | Sau chuyển vẫn giữ sao lưu WordPress vài tuần | 0 |

## 3. Việc bắt buộc khác trước khi lên thật

| Việc | Tình trạng | Cần làm | Ước tính |
|---|---|---|---|
| Đổi tên miền skv.lighting sang web mới | Kịch bản 10 bước đã diễn tập 08/12. Cả 4 bản Caddy (chuyển, khóa form, quay lui) tạo lại và kiểm hợp lệ ngày 18/12 | Nạp bản dời snippet (chỉ đổi vị trí, khách không thấy khác) sau 17:30 ngày 18/12. Ngày chuyển: khoảng 25 phút thao tác + 2 lượt quét | 0,2 giờ + ngày chuyển |
| Chuyển hướng URL cũ (301) | 1.829/1.835 URL đạt. Còn 4 dòng danh mục chưa ghi quyết định mới (`/cart/`, `/checkout/`, bài card Kystar, `/man-hinh-led-p3-trong-nha/`) | Mạnh duyệt 4 dòng, ghi vào danh mục, quét lại phải ra 0 lỗi | 1 giờ (quét ~30 phút) |
| SEO, sitemap | Sitemap 1.507 URL, robots chặn `/admin` và `/api`. Bản thử có noindex đúng ý. Bản chính (đã thử 08/12): không noindex, canonical về `https://skv.lighting` | Xuất số liệu Search Console 8 tuần ngay trước ngày chuyển. Sau chuyển gửi lại sitemap, theo dõi 8 tuần | 0,5 giờ |
| GA4, GTM | `GTM-NW53C6BK` chỉ bật ở bản chính, đã kiểm 08/12 | Sau chuyển: gửi một báo giá thử, xem GA4 Realtime | 0,2 giờ |
| Form báo giá, Zalo | Email báo giá về sales@ đã nhận (Mạnh xác nhận 18/12). Nút Zalo 0968 240 789 và số gọi có trên trang sản phẩm. CSDL còn 2 yêu cầu báo giá thử | Xóa hoặc đánh dấu 2 yêu cầu thử | 0,2 giờ |
| HTTPS | Qua Cloudflare, chứng chỉ gốc trên VPS. Bản chuyển thêm HSTS 1 năm và Permissions-Policy giống WordPress | — | 0 |
| Tài khoản quản trị cho nhân viên | CSDL web mới chưa có tài khoản nào | Đang tạo 18/12; Mạnh tự đặt mật khẩu trong terminal | 0,2 giờ |
| Xóa cache Cloudflare | Không có khóa API trên VPS | Ngày chuyển Mạnh bấm Purge Everything (khoảng 1 phút) | 0 |
| Kế hoạch quay lại khi lỗi | Có, đã thử: khóa form → xuất yêu cầu đã nhận → Caddy về WordPress → xóa cache. Khoảng 10 phút. WordPress giữ nguyên, khóa ghi, vài tuần sau mới tắt | — | 0 |
| Diễn tập lần cuối trước ngày chuyển | Dựng ảnh bản chính, đẩy lên VPS, quét đầy đủ có tài nguyên (~30 phút) | Làm ở bước 0, hôm trước ngày chuyển | 2 giờ |

## 4. Lịch đề xuất

Chỉ thay đổi trên VPS trong khung 12:00–13:00 hoặc sau 17:30. Tránh 02:20–03:40 vì đang chạy sao lưu.

| Ngày | Việc | Khung giờ thay đổi VPS |
|---|---|---|
| Thứ Sáu 18/12 | Tạo tài khoản quản trị; nạp Caddy bản dời snippet; Mạnh duyệt 4 dòng URL cũ | Caddy sau 17:30 |
| Thứ Hai 21/12 | Ảnh: 9 ảnh sản phẩm lệch mẫu, xóa chữ cũ trên ảnh sản phẩm, 8 ảnh dự án (khoảng 6,5 giờ). Ghi 4 dòng URL vào danh mục | Đẩy ảnh lên moi sau 17:30 |
| Thứ Ba 22/12 | Ảnh 20 bài tin đầu, ảnh chia sẻ trang nhóm (3,5 giờ); diễn tập khôi phục CSDL và `/media` (1,5 giờ); dọn bản dump tay | Đổi bản moi 12:00–13:00 |
| Thứ Tư 23/12 | Bước 0: dựng ảnh bản chính, đẩy lên VPS, quét đầy đủ phải ra 0 lỗi; xuất Search Console 8 tuần; báo nhân viên ngừng sửa bài từ 19:00 ngày 24/12 | Sau 17:30 |
| **Thứ Năm 24/12, 19:00** | **Lên thật:** khóa ghi WordPress → sao lưu → đổi Caddy → Mạnh xóa cache Cloudflare → kiểm. Xong quyết định giữ hay quay lại trước khoảng 20:30, quét đầy đủ chạy tiếp tới khoảng 21:00 | Sau 17:30 |
| Thứ Sáu 25/12 trở đi | Gửi lại sitemap, theo dõi Search Console hằng tuần trong 8 tuần; WordPress giữ chạy và khóa ghi | — |

Dự phòng: một việc trước ngày chuyển trễ hoặc quét không ra 0 lỗi thì dời sang **tối thứ Bảy 26/12, 19:00**.

Mạnh cần quyết hoặc làm:
- Duyệt 4 dòng URL cũ.
- Chọn giữ cách hiện ảnh tin như bây giờ, hay làm đủ 16:9 (thêm khoảng 6 giờ).
- Xem 32 ảnh có logo trong thiết kế.
- Giữ một bản `.env`.
- Trực lúc đổi Caddy và xóa cache Cloudflare tối ngày chuyển.
