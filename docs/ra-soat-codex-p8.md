# Rà soát Codex — Phase 8 phần trên máy (21/11)

Codex `exec --sandbox read-only`, rà mù diff Phase 8 (sitemap, robots, llms.txt, JSON-LD, 404, Docker, VPS, sao lưu, a11y).

| Mã | Tệp | Lỗi | Xử lý |
|---|---|---|---|
| P8-01 | Dockerfile | SITE_ENV chỉ có ở stage build, phần dựng động lúc chạy có thể ra sai noindex | `ARG/ENV SITE_ENV` ở stage `chay` |
| P8-02 | docker/vps/compose.yml | `./media` do Compose tạo thuộc root, web UID 1001 không ghi được | Hướng dẫn `install -d -o 1001 -g 1001 media backup` |
| P8-03 | docker/vps/Caddyfile | Tệp đưa vào thùng rác vẫn mở được qua URL tĩnh | Ghi hạn chế đã biết trong docs/khoi-phuc.md (cùng thiết kế với máy tính); gỡ gấp = xoá vĩnh viễn + xoá cache Cloudflare |
| P8-04 | docker/vps/sao-luu.sh | Dump lỗi để lại tệp mang tên bản tốt | Ghi `.tmp` + `umask 077`, kiểm `pg_restore --list`, rồi `mv` |
| P8-05 | docker/vps/sao-luu.sh | `media.tar` cũ bị chuyển đi trước khi bản mới lên xong | Tải lên `media.tar.moi` trước, xong mới cất bản cũ và đổi tên |
| P8-06 | docs/khoi-phuc.md | `pg_restore --clean` để sót bảng của migration mới | `DROP SCHEMA public CASCADE; CREATE SCHEMA …` rồi nạp, rồi migrate |
| P8-07 | docs/khoi-phuc.md | Máy trắng chưa có container `web` để stop/start | Bước 7 chỉ chạy dòng `pg_restore` |
| P8-08 | docs/khoi-phuc.md | `pg-<ngày>` là cú pháp chuyển hướng Bash | Dùng biến `B` |
| P8-09 | scripts/quet-a11y | Tiến độ không gắn với gốc quét | Lưu `goc` trong tệp tiến độ, đổi gốc thì quét lại |

Sửa thêm theo Fable rà tổng thể (docs/ra-soat-fable-tong-the-21-11.md), cùng ngày:
- `src/proxy.ts`: matcher không còn bỏ qua mọi tệp có đuôi — `/wp-login.php`, `/xmlrpc.php`, `/wp-content/themes/…` giờ 404 thật; sitemap Rank Math cũ 301 một bước về `/sitemap.xml`. Ca kiểm trong tests/e2e/mau-trang.spec.ts.
- `docker/vps/Caddyfile`: khối `@chan` giữ lớp chặn tệp nhạy cảm của bộ WordPress; bỏ gợi ý basic_auth cho moi (chặn theo IP ở Cloudflare).
- `.gitattributes`: `*.sh`, `Caddyfile`, `*.yml` luôn LF.
- `scripts/tao-quan-tri.ts`: tạo quản trị viên thật, mật khẩu chỉ qua biến môi trường.
- `.env.example`: `MAIL_FROM` → `SMTP_FROM` (tên code đọc).

## Lượt 2 (xác minh, cùng ngày)

Codex còn 7 mục; đã sửa 6, giữ 1:
- P8-01: `env_file` có thể ghi đè `SITE_ENV` → compose đặt `SITE_ENV` bắt buộc, khớp đuôi `WEB_TAG`, kèm lệnh kiểm noindex.
- P8-04: `pg_restore --list` gây SIGPIPE giả → `zstd -t` + `pg_restore -f /dev/null` đọc hết bản dump.
- P8-05: `copyto` bản cũ rồi `moveto` bản mới đè lên — lỗi ở bước nào cũng còn một bản đủ.
- P8-06: khôi phục vào DB `skv_khoi_phuc`, migrate, kiểm, rồi đổi tên; DB cũ giữ lại để quay lại.
- P8-07/08: `docker compose up -d --wait postgres`; `B='…'` có tên thật trong dấu nháy.
- Mới: slug dưới `images/`, `trang-chu/`, `videos/` và tên tệp hệ thống bị proxy bỏ qua → thêm vào `TIEN_TO_HE_THONG` (CMS từ chối); DB hiện không có slug nào như vậy.
- **Giữ (P8-03):** tệp trong thùng rác vẫn mở qua URL tĩnh — chặn được thì Caddy phải hỏi Payload ở mỗi lượt tải ảnh; ghi là hạn chế đã biết trong docs/khoi-phuc.md.

## Lượt 3 — bản chạy trên máy và script phát hành (cùng ngày)

8 mục, đã sửa cả 8:
1. `TAO-QUAN-TRI-LOCAL.bat` có ký tự tab trong đường dẫn (printf hiểu `\t`) → sửa lại byte.
2. `chay.ps1 -NapLai` xoá volume trước khi kiểm có bản phát hành → kiểm dump trước, `pg_dump` DB hiện tại vào `docker/local/sao-luu/` rồi mới xoá.
3. `docker compose cp` lỗi vẫn chạy tiếp → kiểm `$LASTEXITCODE`, tên tệp tạm theo PID, luôn xoá tệp tạm.
4. Lệnh Docker lỗi hoặc web chưa lên vẫn báo thành công → kiểm mã thoát từng bước, thoát 1 nếu web chưa sẵn sàng sau 90 giây.
5. `docker/local/.env` không bị `.dockerignore` loại (mẫu `.env*` chỉ ở gốc) → thêm `**/.env*` và `docker/local/`.
6. `dung-db-phat-hanh.sh` có thể xoá DB khác nếu truyền tên → chỉ nhận tên bắt đầu bằng `skv_phat_hanh`.
7. `tong-duyet-vps.sh` dọn theo project và mạng cố định → project `skvtd<PID>`, mạng riêng, chỉ xoá mạng do lượt đó tạo.
8. Sitemap: `encodeURI` giữ `&` → mã hoá từng đoạn bằng `encodeURIComponent`.
