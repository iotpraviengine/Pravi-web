# Ngày chuyển: thay skv.lighting (WordPress) bằng web mới (T093)

Bản nháp 26/11/2026, **chờ người dùng duyệt thời điểm**. Theo research mục 9. Mọi bước đổi tên miền/Caddy phải được người dùng
xác nhận trong ngày chuyển. Ghi nhật ký từng bước vào `vps-skv/KHOA-CLAUDE.md`.

## Điều kiện trước (phải đạt hết mới đặt lịch)

| Việc | Trạng thái 26/11 |
|---|---|
| Mọi URL cũ trong sitemap WordPress mở được trên moi (200 hoặc 301 → 200) | Đạt: 1.457/1.457 |
| Sản phẩm, bài viết khớp | Sản phẩm 537/537; bài 862/865 (3 bài mới, sẽ vào ở lần nhập cuối) |
| Email báo giá gửi được (SMTP + email nhận sales@skv.lighting, giống form WordPress) | Đã cấu hình 26/11, 2 email thử gửi thành công; chờ người giữ hộp sales@ xác nhận đã nhận |
| Google Tag Manager `GTM-NW53C6BK` chỉ bật ở site chính | Đã có trong code (d1b3c18) |
| GA4 `G-K0ZK43WPM6` đo được trên web mới (GA4 nằm trong `GTM-NW53C6BK`) | Đạt 27/11: GA4 xuất bản trong `GTM-NW53C6BK` (v7, v8), thẻ loại "Thẻ Google" (loại "Google Analytics" làm đếm 2 page_view), 6 sự kiện click_goi, click_mess, click_zalo, click_form, tren_5giay, tren_1phut; đã gỡ mu-plugin `GTM-PGXL67R` trên WordPress; web mới có GA4 khi SITE_ENV=chinh. Form /bao-gia/ của web mới: đẩy dataLayer `gui_bao_gia` (loai_form, trang_gui, san_pham; không thông tin cá nhân) khi gửi thành công (fe42b8a, test T113), GTM v9 có trigger + thẻ GA4 Event `gui_bao_gia`. Chỉ kiểm thật được sau khi web mới chạy SITE_ENV=chinh: thêm vào bước kiểm sau chuyển |
| Sao lưu hằng đêm web mới lên Drive + diễn tập khôi phục | Cron 02:40, chạy thử + khôi phục khớp số bản ghi 26/11 |
| `/feed/` không 404 | Chuyển hướng về /tin-tuc/ (migration 20261126_120000) |
| Số liệu Search Console (mốc SC-002) → `docs/so-lieu-truoc-chuyen.md` | Có mốc 7 ngày (17–23/11); nên xuất thêm bản 3 tháng ngay trước ngày chuyển |
| Người dùng chốt giao diện các trang chính (trang chủ, hub, bài viết) | **Chưa**: mới chốt trang sản phẩm |
| Kiểm Lighthouse điện thoại + quét khả năng truy cập toàn site (T085, T087) | **Chưa** |

## Chọn giờ

Tối hoặc cuối tuần, ít khách (xem GA/GTM giờ thấp điểm). Tránh 02:30–03:30 (sao lưu WordPress + web mới + đẩy Drive).
Dự kiến 60–90 phút. Báo nhân viên **ngừng sửa bài trên cả hai web** từ bước 1 tới hết bước 6.

## Các bước

1. **Khóa ghi WordPress.** Bật chế độ bảo trì cho trang quản trị (khách vẫn xem được). Ghi giờ khóa = **mốc**.
2. **Sao lưu ba thứ** (giữ ít nhất 8 tuần):
   - WordPress: `/srv/skv/scripts/sao-luu.sh` (CSDL) và gói `wp-content` hiện có trên Drive.
   - Web mới: `/srv/skv-gd2/sao-luu.sh` (pg_dump đã kiểm đọc lại được, đẩy Drive).
   - Caddy: `cp /srv/skv/conf/Caddyfile /srv/skv/backup/Caddyfile.truoc-chuyen-$(date +%F_%H%M)`.
3. **Nhập lần cuối từ dump WordPress mới** (máy tính, theo `docs/nhap-wordpress.md`): chép dump mới về, `payload migrate`,
   `npm run nhap:wp -- --nhap thuong-hieu,nhom,san-pham,da-soat,tai-lieu,chuyen-huong` (không `--ghi-de`: giữ phần đã biên tập),
   rồi đẩy dữ liệu lên Postgres VPS theo quy trình đã dùng cho moi. Kiểm số bài/sản phẩm khớp WordPress.
4. **Dựng ảnh site chính**: `bash scripts/dong-anh-docker.sh chinh` (SITE_ENV=chinh: bỏ noindex, bật GTM). Đẩy ảnh web +
   migrate lên VPS. Dựng **compose site chính** riêng (thư mục `/srv/skv-chinh` hoặc đổi `/srv/skv-gd2` sang `SITE_ENV=chinh`
   khớp đuôi tag `-chinh`, kèm cùng `.env` SMTP). Chạy migrate.
5. **Quét URL qua tên miền thử với ảnh chính** trước khi đổi tên miền: `scripts/quet-url` toàn bộ (mục tiêu 100 % 200/301→200),
   kiểm `curl -s <url> | grep -c noindex` = 0 ở ảnh chính.
6. **Đổi Caddy**: trong khối `skv.lighting { ... }` của `/srv/skv/conf/Caddyfile` thay `import skv_site` bằng `import skv_gd2`
   (xem ghi chú cuối Caddyfile), giữ nguyên `@khong_qua_cloudflare` và header bảo vệ (thêm X-Frame-Options/HSTS vào
   snippet `skv_gd2` nếu chưa có). `caddy validate` rồi `caddy reload`.
7. **Xóa cache Cloudflare** (Purge Everything) cho skv.lighting.
8. **Kiểm sau chuyển trên tên miền chính, qua Cloudflare** (T096): trang chủ, 5 sản phẩm, 5 bài, /lien-he/, /bao-gia/ (gửi một
   yêu cầu thử, email về sales@), sitemap (không hreflang en/zh), robots chặn `/admin`, không trang nào noindex, GTM có trong
   mã trang và Tag Assistant thấy lượt xem, GA4 Realtime thấy sự kiện `gui_bao_gia` từ yêu cầu thử; quét toàn bộ URL cũ. Ghi `docs/ket-qua-sau-chuyen.md`.
9. **Search Console**: gửi lại sitemap mới; theo dõi hằng tuần 8 tuần (T097), báo người dùng khi lượt nhấp tuần nào < 80 % mốc.
10. **WordPress giữ chỉ đọc vài tuần** (container vẫn chạy nhưng không nhận tên miền), sau đó mới tắt.

## Quay lui (nếu bước 8 không đạt)

1. Tắt nhận form ở web mới (hiện Zalo/số điện thoại dạng chữ) = mốc khóa.
2. Xuất mọi yêu cầu báo giá đến sau giờ chuyển (collection "Yêu cầu báo giá") và gửi cho sales — không bỏ sót đơn nào.
3. Caddy: đổi lại `import skv_site`, `caddy reload` (hoặc chép Caddyfile đã sao lưu ở bước 2).
4. Xóa cache Cloudflare, quét lại vài URL. Mở khóa ghi WordPress.

## Ai làm gì

- Người dùng: duyệt giờ chuyển; xác nhận ở bước 6; báo nhân viên ngừng sửa bài; cung cấp số liệu Search Console.
- Claude: bước 2–8 trên VPS/máy tính, ghi nhật ký, báo kết quả từng bước.
