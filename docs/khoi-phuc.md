# Khôi phục web giai đoạn 2 từ sao lưu (T089)

Sao lưu do `docker/vps/sao-luu.sh` tạo mỗi đêm lúc 2:40, cùng lịch với bộ WordPress:

| Gì | Ở đâu | Giữ |
|---|---|---|
| CSDL Postgres (`pg_dump -Fc`, nén zstd) | VPS `/srv/skv-gd2/backup/pg-*.dump.zst` và Drive `SKV-VPS-saoluu/gd2/csdl/` | 7 bản trên VPS, 30 ngày trên Drive |
| Ảnh tải lên mới (`/media`) | Drive `SKV-VPS-saoluu/gd2/media.tar` (bản trước khi thay ở `da-thay-doi/<ngày>/`) | bản mới nhất + 30 ngày bản cũ |
| Ảnh WordPress (`/wp-content/uploads`) | Drive `SKV-VPS-saoluu/wp-content/uploads-YYYY-MM.tar`, do `sao-luu-drive.sh` của bộ WordPress đóng gói | như bộ WordPress |
| Bộ cài (compose, Caddyfile, script, **không có `.env`**) | Drive `SKV-VPS-saoluu/gd2/cau-hinh/bo-cai.tar` | bản mới nhất |

**Hạn chế đã biết (Codex P8-03):** Caddy phục vụ `/media` và `/wp-content/uploads` thẳng từ đĩa, không qua quyền của
Payload, nên tệp đưa vào thùng rác vẫn mở được bằng URL cũ cho tới khi xoá vĩnh viễn (xoá vĩnh viễn xoá cả tệp). Tệp cần gỡ
gấp: xoá vĩnh viễn rồi xoá cache Cloudflare URL đó.

`.env` (mật khẩu Postgres, `PAYLOAD_SECRET`, SMTP) **không** nằm trong sao lưu nào. Bản giấy hoặc trình quản lý mật khẩu
của công ty phải giữ một bản; mất `PAYLOAD_SECRET` thì mọi phiên đăng nhập và khóa API AI phải cấp lại.

## 1. Khôi phục CSDL trên VPS đang chạy (lỡ xoá, nhập hỏng)

Khôi phục vào **một DB mới** (`skv_khoi_phuc`), migrate ở đó, kiểm, rồi mới đổi tên — DB đang phục vụ không bị đụng tới
cho tới bước đổi tên, lỗi ở bước nào cũng quay lại được (Codex P8 lượt 2).

```bash
cd /srv/skv-gd2
B='backup/pg-2026-11-30_0240.dump.zst'                   # tên tệp thật; bản trên Drive: rclone copy gdrive:SKV-VPS-saoluu/gd2/csdl/<tệp> backup/
zstd -q -t "$B"                                          # tệp nén còn nguyên
P='docker compose exec -T postgres'
$P sh -c 'dropdb -U "$POSTGRES_USER" --if-exists skv_khoi_phuc && createdb -U "$POSTGRES_USER" skv_khoi_phuc'
zstd -dc "$B" | $P sh -c 'pg_restore -U "$POSTGRES_USER" -d skv_khoi_phuc --no-owner --single-transaction --exit-on-error'
# Migrate trên DB mới (bản sao lưu có thể cũ hơn code đang chạy)
docker compose --profile tools run --rm -e DATABASE_URL="$(grep '^DATABASE_URL=' .env | cut -d= -f2- | sed 's#/skv$#/skv_khoi_phuc#')" migrate
# Kiểm số liệu trước khi đổi
$P psql -U skv -d skv_khoi_phuc -tAc "select (select count(*) from san_pham), (select count(*) from bai_viet), (select count(*) from duong_dan)"
# Đổi: dừng web → đổi tên (giữ DB cũ là skv_cu để quay lại) → chạy web
docker compose stop web
$P psql -U skv -d postgres -v ON_ERROR_STOP=1 -c "ALTER DATABASE skv RENAME TO skv_cu_$(date +%Y%m%d%H%M)" -c "ALTER DATABASE skv_khoi_phuc RENAME TO skv"
docker compose start web
```

Quay lại bản trước: dừng web, đổi tên ngược (`skv` → `skv_khoi_phuc`, `skv_cu_…` → `skv`), chạy web. Xoá `skv_cu_…` khi đã
chắc (vài ngày). Kiểm: mở `/admin`, đếm sản phẩm/bài; chạy quét URL nếu là môi trường thử. Ghi việc đã làm vào nhật ký VPS
(`vps-skv/KHOA-CLAUDE.md` nếu Claude làm).

## 2. Dựng lại trên máy trắng (VPS hỏng, chuyển nhà cung cấp)

1. Cài Docker, rclone; cấu hình remote `gdrive` (tài khoản Drive công ty, quyền `drive.file`).
2. Dựng bộ WordPress trước theo `vps-skv/SO-TAY-VAN-HANH.md` (Caddy và ảnh `/wp-content/uploads` nằm ở đó).
3. Lấy bộ cài: `mkdir -p /srv/skv-gd2 && cd /srv/skv-gd2 && rclone cat gdrive:SKV-VPS-saoluu/gd2/cau-hinh/bo-cai.tar | tar -xf -`.
4. Viết lại `.env` từ bản giữ riêng (mục trên). `WEB_TAG` = thẻ ảnh muốn chạy.
5. Nạp ảnh web: trên máy tính `docker save skv/web-gd2:<tag> skv/web-gd2-migrate:<tag> | zstd -T0 | ssh vps 'zstd -d | docker load'`
   (hoặc build lại từ git đúng commit theo `Dockerfile`).
6. Ảnh tải lên mới: `rclone cat gdrive:SKV-VPS-saoluu/gd2/media.tar | tar -C /srv/skv/data/caddy -xf -` (tạo `gd2-media`), rồi `chown -R 1001:1001 /srv/skv/data/caddy/gd2-media`.
7. `install -d -o 1001 -g 1001 /srv/skv/data/caddy/gd2-media && install -d backup && docker compose up -d --wait postgres`; chép bản sao lưu vào `backup/`, đặt
   `B='backup/pg-2026-11-30_0240.dump.zst'` (tên thật, trong dấu nháy), rồi chạy
   `zstd -dc "$B" | docker compose exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --single-transaction --exit-on-error'`
   (DB mới đã trống; chưa có container `web` để dừng hay khởi động).
8. `docker compose --profile tools run --rm migrate && docker compose up -d web`.
9. Thêm khối `docker/vps/Caddyfile` vào Caddyfile của bộ WordPress, `caddy reload`.

## 3. Diễn tập (T092, bắt buộc trước ngày chuyển)

Khôi phục bản sao lưu mới nhất vào **một Postgres trắng trên máy tính** (không đụng VPS):

```bash
docker run -d --name pg-khoi-phuc -e POSTGRES_USER=skv -e POSTGRES_PASSWORD=tam -e POSTGRES_DB=skv -p 127.0.0.1:5433:5432 postgres:17-alpine
B='pg-2026-11-30_0240.dump.zst'                          # tên tệp thật tải từ Drive
zstd -dc "$B" | docker exec -i pg-khoi-phuc pg_restore -U skv -d skv --no-owner --exit-on-error
DATABASE_URL=postgres://skv:tam@127.0.0.1:5433/skv PORT=3010 npm start   # rồi quét URL qua cổng 3010
docker rm -f pg-khoi-phuc
```

Đạt khi: quét URL toàn bộ 0 lỗi, số sản phẩm/bài khớp bản đang chạy, ảnh `/media` mở được. Ghi thời gian từng bước vào
`docs/ket-qua-nghiem-thu.md`.
