#!/bin/bash
# T090 phần trên máy (Fable rà tổng thể 21/11): chạy ĐÚNG docker/vps/compose.yml trong một thư mục tạm, mạng `skv_default`
# giả, nạp DB phát hành, migrate bằng ảnh migrate, chạy web, tạo tải, ghi đỉnh RAM từng container. Không đụng VPS.
#
#   bash scripts/tong-duyet-vps.sh <WEB_TAG> <tệp dump phát hành>
#   vd: bash scripts/tong-duyet-vps.sh 88ec7b8-thu du-lieu/phat-hanh/skv_phat_hanh-20261121-1500.dump
# Kết quả: du-lieu/bao-cao/tong-duyet-vps.txt. Ngưỡng dừng (research 9 / Fable): web + postgres đỉnh > 1,6 GB thì không lên VPS
# 4 GB đang chạy WordPress (WordPress + MariaDB + Redis + Caddy đã dùng ~1,6 GB, giữ ≥ 0,8 GB trống).
set -euo pipefail
cd "$(dirname "$0")/.."
TAG=${1:?WEB_TAG}
DUMP=${2:?tệp dump}
[ -f "$DUMP" ] || { echo "Không thấy $DUMP"; exit 1; }
GOC_DA=$(pwd)
TD=$(mktemp -d)
# Codex P8 lượt 3: project và mạng riêng cho mỗi lượt — chỉ dọn tài nguyên do lượt này tạo.
export COMPOSE_PROJECT_NAME="skvtd$$"
MANG="skv_default_td$$"
TAO_MANG=0
trap 'cd "$TD" && docker compose down -v >/dev/null 2>&1; [ "$TAO_MANG" = 1 ] && docker network rm "$MANG" >/dev/null 2>&1; rm -rf "$TD"' EXIT
cp docker/vps/compose.yml "$TD/"
cd "$TD"
sed -i "s#^  skv_default:#  $MANG:#; s#^      skv_default:#      $MANG:#" compose.yml
mkdir -p media backup
MK=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')
{
  echo "WEB_TAG=$TAG"
  echo "SITE_ENV=${TAG##*-}"
  echo "POSTGRES_PASSWORD=$MK"
  echo "DATABASE_URL=postgres://skv:$MK@postgres:5432/skv"
  echo "PAYLOAD_SECRET=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  echo "TAT_QUET_EMAIL=1"
} > .env
# Trên máy: uploads lấy từ du-lieu/uploads thay cho /srv/skv/html/wp-content/uploads; mở cổng 3013 để đo.
sed -i "s#/srv/skv/html/wp-content/uploads#$(cygpath -m "$GOC_DA/du-lieu/uploads" 2>/dev/null || echo "$GOC_DA/du-lieu/uploads")#" compose.yml
cat > compose.override.yml <<'EOF'
services:
  web:
    ports: ["127.0.0.1:3013:3000"]
EOF
docker network create "$MANG" >/dev/null && TAO_MANG=1
docker compose up -d --wait postgres
docker compose exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --single-transaction --exit-on-error' < "$GOC_DA/$DUMP"
docker compose --profile tools run --rm migrate
docker compose up -d web
for _ in $(seq 1 90); do curl -sf -o /dev/null http://127.0.0.1:3013/robots.txt && break; sleep 1; done

DINH="$TD/dinh.txt"; : > "$DINH"
( while sleep 1; do docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' >> "$DINH" 2>/dev/null || true; done ) &
DO=$!
# Tải: sitemap rồi lần lượt mọi URL (4 luồng), lạnh — gần với bot quét sau ngày chuyển.
curl -s http://127.0.0.1:3013/sitemap.xml | grep -oE '<loc>[^<]+' | sed -E 's#<loc>https?://[^/]+##' > urls.txt
BD=$(date +%s)
xargs -P 4 -I{} curl -s -o /dev/null -w '%{http_code}\n' "http://127.0.0.1:3013{}" < urls.txt | sort | uniq -c > ma.txt
GIAY=$(( $(date +%s) - BD ))
kill $DO 2>/dev/null || true

doi() { awk '{ v=$2; u=v; gsub(/[0-9.]/,"",u); gsub(/[A-Za-z]/,"",v); m=(u=="GiB")?v*1024:(u=="KiB")?v/1024:v; if (m>mx[$1]) mx[$1]=m } END { for (k in mx) printf "%s %.0f MiB\n", k, mx[k] }' "$DINH"; }
{
  echo "Tổng duyệt compose VPS trên máy — $(date '+%F %T'), ảnh $TAG"
  echo "URL trong sitemap: $(wc -l < urls.txt), thời gian $GIAY s (4 luồng)"
  echo "Mã trả về:"; cat ma.txt
  echo "Đỉnh RAM từng container:"; doi
  echo "Lúc nghỉ sau tải:"; docker stats --no-stream --format '{{.Name}} {{.MemUsage}}'
} | tee "$GOC_DA/du-lieu/bao-cao/tong-duyet-vps.txt"
