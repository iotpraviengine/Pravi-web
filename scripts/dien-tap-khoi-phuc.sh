#!/bin/bash
# Diễn tập khôi phục (T092, docs/khoi-phuc.md mục 3): nạp một bản pg_dump vào Postgres TRẮNG (container tạm, cổng 5433), chạy web
# bản build hiện có trên cổng 3010 với DB đó, quét toàn bộ URL cũ, ghi thời gian từng bước. Không đụng DB thử hay VPS.
#   bash scripts/dien-tap-khoi-phuc.sh <tệp .dump hoặc .dump.zst>
set -euo pipefail
# Git Bash: không tự đổi /tmp/... trong đối số docker exec thành đường dẫn Windows.
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")/.."
DUMP=${1:?tệp dump}
[ -f "$DUMP" ] || { echo "Không thấy $DUMP"; exit 1; }
TEN="pg-khoi-phuc-$$"
MK=$(head -c 18 /dev/urandom | od -An -tx1 | tr -d ' \n')
RA=du-lieu/bao-cao/dien-tap-khoi-phuc.txt
SV=""
don() { [ -n "$SV" ] && kill "$SV" 2>/dev/null; docker rm -f "$TEN" >/dev/null 2>&1 || true; }
trap don EXIT
moc() { echo "$(date '+%H:%M:%S') $*" | tee -a "$RA"; }
: > "$RA"
BD=$(date +%s)
moc "Bắt đầu — bản sao lưu $(basename "$DUMP") ($(du -h "$DUMP" | cut -f1))"
docker run -d --name "$TEN" -e POSTGRES_USER=skv -e POSTGRES_PASSWORD="$MK" -e POSTGRES_DB=skv -p 127.0.0.1:5433:5432 postgres:17-alpine >/dev/null
for _ in $(seq 1 60); do docker exec "$TEN" pg_isready -U skv -d skv >/dev/null 2>&1 && break; sleep 1; done
moc "Postgres trắng sẵn sàng"
docker cp "$DUMP" "$TEN":/tmp/b.dump
case "$DUMP" in
  *.zst) docker exec "$TEN" sh -c 'apk add -q zstd >/dev/null && zstd -dq /tmp/b.dump -o /tmp/b.raw && mv /tmp/b.raw /tmp/b.dump' ;;
esac
docker exec "$TEN" pg_restore -U skv -d skv --no-owner --single-transaction --exit-on-error /tmp/b.dump
moc "Đã nạp: $(docker exec "$TEN" psql -U skv -d skv -tAc "select count(*) from san_pham") sản phẩm, $(docker exec "$TEN" psql -U skv -d skv -tAc "select count(*) from bai_viet") bài, $(docker exec "$TEN" psql -U skv -d skv -tAc "select count(*) from duong_dan") đường dẫn"
DATABASE_URL="postgres://skv:$MK@127.0.0.1:5433/skv" PORT=3010 TAT_QUET_EMAIL=1 npx next start -p 3010 > du-lieu/bao-cao/dien-tap-server.log 2>&1 &
SV=$!
for _ in $(seq 1 90); do curl -sf -o /dev/null http://127.0.0.1:3010/robots.txt && break; sleep 1; done
moc "Web chạy trên DB khôi phục (cổng 3010)"
npm run quet:url -- --goc http://127.0.0.1:3010 --moi-truong thu 2>&1 | tail -2 | tee -a "$RA"
moc "Xong sau $(( $(date +%s) - BD )) giây"
