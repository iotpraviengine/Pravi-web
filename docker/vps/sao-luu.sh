#!/bin/bash
# Sao lưu web giai đoạn 2 (T089) — CHƯA cài trên VPS. Cùng lịch và cùng nơi với bộ WordPress (/srv/skv/scripts/sao-luu*.sh):
#   cron 2:40 sáng (sau CSDL WordPress lúc 2:30, trước lúc đẩy Drive 3:00) — thêm vào /etc/cron.d/skv:
#   40 2 * * * root /srv/skv-gd2/sao-luu.sh >> /var/log/skv-sao-luu.log 2>&1
#
# 1. pg_dump định dạng custom (-Fc, khôi phục chọn lọc được) → /srv/skv-gd2/backup/pg-YYYY-MM-DD_HHMM.dump.zst, giữ 7 bản.
# 2. Ảnh tải lên mới (/srv/skv/data/caddy/gd2-media) → một gói tar, chỉ đẩy lại khi có thay đổi.
# 3. Đẩy lên Google Drive công ty bằng rclone đã cấu hình (remote "gdrive", thư mục SKV-VPS-saoluu/gd2/), giữ 30 ngày.
# Ảnh WordPress (/wp-content/uploads) đã được sao-luu-drive.sh của bộ WordPress đóng gói theo tháng — không đẩy hai lần.
# Không bao giờ đẩy .env. Khôi phục: docs/khoi-phuc.md.
set -euo pipefail
cd /srv/skv-gd2
D=$(date +%F_%H%M)
HOM_NAY=$(date +%F)
R=gdrive:SKV-VPS-saoluu/gd2
OPT="--retries 5 --low-level-retries 10 --stats 0 --tpslimit 4 --drive-chunk-size 64M"
mkdir -p backup backup/.drive-state
LOI=0

# 1. CSDL Postgres (trong container; mật khẩu nằm sẵn trong biến của container, không lộ ra dòng lệnh).
# Codex P8-04: ghi vào tệp .tmp (pipefail bắt lỗi pg_dump), kiểm đọc lại được, rồi mới đổi tên — tệp mang tên bản hoàn chỉnh
# luôn là bản tốt; bản hỏng không vào Drive, không đẩy bản tốt cũ ra khỏi 7 bản giữ lại.
umask 077
TAM="backup/pg-$D.dump.zst.tmp"
trap 'rm -f "$TAM"' EXIT
docker compose exec -T postgres sh -c 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner' | zstd -q -10 -T0 > "$TAM"
# Codex P8 lượt 2: `pg_restore --list` chỉ đọc mục lục rồi thoát → zstd nhận SIGPIPE, pipefail báo lỗi giả. Kiểm cả tệp nén
# và cho pg_restore đọc HẾT bản dump (ra /dev/null).
zstd -q -t "$TAM"
zstd -dc "$TAM" | docker compose exec -T postgres pg_restore -f /dev/null
if [ "$(stat -c %s "$TAM")" -lt 10240 ]; then
  echo "$(date '+%F %T') LOI: ban sao luu Postgres qua nho, giu nguyen cac ban cu"; exit 1
fi
mv "$TAM" "backup/pg-$D.dump.zst"
ls -1t backup/pg-*.dump.zst | tail -n +8 | xargs -r rm -f
echo "$(date '+%F %T') sao luu Postgres gd2: $(du -h "backup/pg-$D.dump.zst" | cut -f1), o dia con trong: $(df -h / | awk 'NR==2{print $4}')"

# 2 + 3. Đẩy Drive
if command -v rclone >/dev/null && rclone listremotes | grep -q '^gdrive:'; then
  rclone copy backup "$R/csdl" --include "pg-*.dump.zst" --max-age 3d $OPT || LOI=$((LOI + 1))
  rclone delete "$R/csdl" --min-age 30d $OPT || true

  MEDIA=/srv/skv/data/caddy/gd2-media
  dau=$(find "$MEDIA" -type f -printf '%p %s %T@\n' 2>/dev/null | sort | md5sum | cut -d' ' -f1)
  if [ "$(cat backup/.drive-state/media 2>/dev/null)" != "$dau" ]; then
    # Codex P8-05: tải bản mới lên tên tạm trước; xong mới cất bản cũ và đổi tên — lỗi giữa chừng không mất bản đang có.
    if tar -C "$(dirname "$MEDIA")" -cf - "$(basename "$MEDIA")" | rclone rcat "$R/media.tar.moi" $OPT; then
      # Chép (không chuyển) bản cũ sang da-thay-doi; moveto sau ghi đè bản hiện hành — lỗi ở bước nào cũng còn một bản đủ.
      if [ -n "$(rclone lsf "$R/media.tar" 2>/dev/null || true)" ]; then rclone copyto "$R/media.tar" "$R/da-thay-doi/$HOM_NAY/media.tar" $OPT; fi
      if rclone moveto "$R/media.tar.moi" "$R/media.tar" $OPT; then echo "$dau" > backup/.drive-state/media; echo "  da day media.tar"; else LOI=$((LOI + 1)); fi
    else
      LOI=$((LOI + 1)); rclone deletefile "$R/media.tar.moi" $OPT 2>/dev/null || true
    fi
  fi
  rclone delete "$R/da-thay-doi" --min-age 30d $OPT || true
  rclone rmdirs "$R/da-thay-doi" --leave-root $OPT || true

  # Bộ cài (compose, Caddyfile, script) — KHÔNG có .env
  tar -cf - --exclude=.env --exclude=backup --exclude=data --exclude=media . | rclone rcat "$R/cau-hinh/bo-cai.tar" $OPT || LOI=$((LOI + 1))
else
  echo "  CHUA co rclone remote gdrive: chi giu ban sao luu tren VPS"; LOI=$((LOI + 1))
fi

[ "$LOI" -eq 0 ] && echo "  day Drive xong" || { echo "  $LOI loi khi day Drive"; exit 2; }
