#!/bin/bash
# Đóng ảnh Docker web giai đoạn 2 trên máy tính (T088).  bash scripts/dong-anh-docker.sh [thu|chinh]
#   thu   (mặc định) — NEXT_PUBLIC_SITE_URL=https://moi.skv.lighting, SITE_ENV=thu (noindex toàn site)
#   chinh — https://skv.lighting, SITE_ENV=chinh (chỉ dùng cho ngày chuyển)
# Cần DB thử đang chạy (docker compose -f docker/dev.yml up -d postgres). Chuỗi kết nối lấy từ .env.local, đổi máy chủ thành
# host.docker.internal và đưa vào build bằng secret (không in ra, không lưu vào ảnh).
set -euo pipefail
cd "$(dirname "$0")/.."
MOI_TRUONG=${1:-thu}
case "$MOI_TRUONG" in
  thu) URL=https://moi.skv.lighting ;;
  chinh) URL=https://skv.lighting ;;
  local) URL=http://localhost:8090 ;;   # bản chạy trên máy (docker/local, CHAY-WEB-LOCAL.bat) — noindex như bản thử
  *) echo "Dùng: $0 [thu|chinh|local]"; exit 1 ;;
esac
[ -z "$(git status --porcelain)" ] || echo "CẢNH BÁO: còn thay đổi chưa commit — ảnh sẽ khác commit $(git rev-parse --short HEAD)"
TAG="$(git rev-parse --short HEAD)-$MOI_TRUONG"
TAM=$(mktemp)
trap 'rm -f "$TAM"' EXIT
grep -E '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d '"\r' | sed -E 's#@(localhost|127\.0\.0\.1)([:/])#@host.docker.internal\2#' > "$TAM"
[ -s "$TAM" ] || { echo "Không thấy DATABASE_URL trong .env.local"; exit 1; }
for dich in chay dung; do
  ten=skv/web-gd2; [ "$dich" = dung ] && ten=skv/web-gd2-migrate
  SE=$MOI_TRUONG; [ "$SE" = local ] && SE=thu
  docker build --target "$dich" --secret id=db_url,src="$TAM" --build-arg NEXT_PUBLIC_SITE_URL="$URL" --build-arg SITE_ENV="$SE" -t "$ten:$TAG" .
done
echo "Xong: skv/web-gd2:$TAG, skv/web-gd2-migrate:$TAG  (WEB_TAG=$TAG trong /srv/skv-gd2/.env)"
