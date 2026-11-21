# Kết quả nghiệm thu trên môi trường thử (T092)

Môi trường thử: **https://moi.skv.lighting** — dựng 21/11 trên VPS thật cạnh WordPress (nhật ký `vps-skv/KHOA-CLAUDE.md`),
ảnh Docker `skv/web-gd2:aae42cb-thu`, DB phát hành `skv_phat_hanh-20261121-1443` (dump WordPress 21/11, không dữ liệu thử),
qua Cloudflare (mây cam, chỉ IP văn phòng theo luật 5 trong `vps-skv/LUAT-CLOUDFLARE.md`), `noindex` toàn site.

## Đã kiểm (21/11)

| Hạng mục | Cách kiểm | Kết quả |
|---|---|---|
| Sức chứa (T090) | Đo VPS chỉ đọc trước khi dựng; `docker stats` sau khi chạy | RAM khả dụng 2.570 → 2.336 MB; web 118 MB, postgres 95 MB (tải toàn bộ trên máy: đỉnh 407 + 132 MB) |
| Web chính không gián đoạn | `skv.lighting/` trước và sau `caddy reload` | 200 / 200; Caddy không khởi động lại |
| Toàn bộ URL cũ qua Cloudflare (quickstart 3, SC-001) | `npm run quet:url -- --goc https://moi.skv.lighting --moi-truong thu` | **1.835 / 1.835 đạt, 0 lỗi** (sống 200, 301 một bước, 410, noindex môi trường thử) |
| Tệp nhạy cảm, đường dẫn WordPress | `/wp-login.php`, `/xmlrpc.php`, `/.env` | 404 |
| Sitemap, robots | `/sitemap.xml`, `/robots.txt` | 1.505 URL tuyệt đối `https://moi.skv.lighting/…`, không hreflang; robots chặn /admin /api /tim-kiem |
| Truy cập ngoài văn phòng | Điện thoại 4G mở moi | (người dùng tự kiểm — phải bị chặn) |

## Lighthouse trên moi qua Cloudflare (21/11, ảnh 1dfbdc4-thu, giao diện trang chủ)

Điện thoại, mô phỏng 4G chậm, 3 lượt, lấy trung vị:

| Trang | LCP | CLS | Hiệu năng | Truy cập |
|---|---|---|---|---|
| / | 2,25 s ✔ | 0 | 0,67 | 1 |
| /novastar-h5/ | 3,43 s | 0 | 0,90 | 1 |
| /boe-byh012-ultra-p1-25/ | 3,58 s | 0 | 0,90 | 0,96 |
| /may-phun-khoi-1000w/ | 3,85 s | 0 | 0,87 | 0,96 |
| /den-chieu-logo-15w/ | 3,96 s | 0 | 0,87 | 1 |
| /pixelhue-p10/ | 4,02 s | 0 | 0,86 | 0,96 |

CLS đạt hết. LCP trang sản phẩm chưa đạt < 2,5 s (SC-003): phần tử LCP là ảnh sản phẩm đầu trang (đã có srcset webp); phần chậm
là JS Next/React và font tải trước ảnh trên mạng mô phỏng. Việc khó còn mở — giao Fable xem phương án (ảnh LCP preload / bớt JS
client ở trang sản phẩm / font subset).

### Sau sửa LCP của Fable (ảnh 8b4ae11-thu, docs/ra-soat-fable-lcp-21-11.md)

Bỏ `Critical-CH` của withPayload (Chrome không còn tải lại trang lần đầu), logo WebP 96 px ưu tiên thấp, tắt tải trước trang chủ:

| Trang | Trước | Sau | Hiệu năng |
|---|---|---|---|
| / | 2,25 s | **2,02 s ✔** | 0,72 |
| /den-chieu-logo-15w/ | 3,96 s | 2,86 s | 0,95 |
| /may-phun-khoi-1000w/ | 3,85 s | 2,90 s | 0,93 |
| /novastar-h5/ | 3,43 s | 3,02 s | 0,94 |
| /boe-byh012-ultra-p1-25/ | 3,58 s | 3,19 s | 0,92 |
| /pixelhue-p10/ | 4,02 s | 3,49 s | 0,91 |

Còn chờ người dùng quyết: tạo bản `.webp` cho ảnh WordPress chưa có (~15.000 tệp, thư mục 2026/xx) và đưa lên thư mục uploads
trên VPS (ước −300–400 ms ở P10, BOE, đèn logo); tắt Email Address Obfuscation trên Cloudflare (ước −0–100 ms).

## Diễn tập khôi phục (21/11, docs/khoi-phuc.md mục 3)

`bash scripts/dien-tap-khoi-phuc.sh du-lieu/phat-hanh/skv_phat_hanh-20261121-1443.dump`: nạp bản sao lưu 13 MB vào Postgres 17 trắng
(container tạm, cổng 5433), chạy bản build hiện có trên DB đó (cổng 3010), quét toàn bộ URL cũ.

| Bước | Mốc |
|---|---|
| Postgres trắng sẵn sàng | 3 s |
| Nạp xong: 537 sản phẩm, 862 bài, 1.498 đường dẫn | 8 s |
| Web chạy trên DB khôi phục | 1 phút 50 s |
| Quét URL: 1.835 / 1.835 đạt, 0 lỗi | 3 phút 25 s (xong) |

Ảnh không cần khôi phục riêng ở bước này: web đọc ảnh WordPress từ thư mục uploads giữ nguyên trên VPS
(media mới tải lên Payload nằm ở `/srv/skv/data/caddy/gd2-media` — chưa diễn tập khôi phục phần này; cần đưa vào lịch sao lưu trước khi chạy chính thức). Báo cáo: `du-lieu/bao-cao/dien-tap-khoi-phuc.txt`.

## Còn lại trong T092

- LCP trang sản phẩm < 2,5 s (SC-003) — xem mục trên.
- Quét a11y toàn bộ trên moi (đã chạy đủ trên bản local cùng ảnh; chạy lại trên moi khi cần) — SC-005.
- Gửi form báo giá thật trên moi với SMTP thật (cần `SMTP_*` trong `/srv/skv-gd2/.env` — người dùng đặt), kiểm email tới (quickstart 7).
- Một nhân viên thật thao tác trang quản trị (SC-004) — cần tài khoản quản trị trên moi.
