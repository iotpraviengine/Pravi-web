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

## Còn lại trong T092

- Lighthouse trên moi qua Cloudflare (trang chủ + 5 sản phẩm) — SC-003.
- Quét a11y toàn bộ trên moi (đã chạy đủ trên bản local cùng ảnh; chạy lại trên moi khi cần) — SC-005.
- Gửi form báo giá thật trên moi với SMTP thật (cần `SMTP_*` trong `/srv/skv-gd2/.env` — người dùng đặt), kiểm email tới (quickstart 7).
- Thử khôi phục sao lưu Postgres + ảnh vào máy trắng (docs/khoi-phuc.md mục 3).
- Một nhân viên thật thao tác trang quản trị (SC-004) — cần tài khoản quản trị trên moi.
