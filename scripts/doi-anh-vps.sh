#!/bin/bash
# Đổi ảnh web bản thử moi.skv.lighting trên VPS (02/12 — trước đây script này chỉ nằm ở thư mục tạm của từng phiên).
# Dùng (trên VPS, sudo):  bash doi-anh-vps.sh <tag mới> <tag đang chạy đã kiểm>      ví dụ: d968019-thu def4038-thu
# Trước đó: đóng ảnh bằng scripts/dong-anh-docker.sh thu, docker save | gzip, scp, docker load; có migration thì chạy thử trên
# bản sao CSDL trước. Script: dừng nếu WEB_TAG lúc đổi khác tag đã kiểm (phiên khác vừa đổi), sao lưu CSDL, migrate (gắn media),
# đổi web, làm nóng chỉ mục tìm kiếm, kiểm mã trang, dọn ảnh cũ (giữ tag mới + tag cũ để quay lui). Ghi lại vào KHOA-CLAUDE.md.
set -euo pipefail
TAG="$1"; CU="$2"
cd /srv/skv-gd2
umask 077
# 02/12: dừng nếu bản đang chạy không phải bản cũ đã kiểm (phiên khác vừa đổi) — không đè lên deploy của người khác.
DANG_CHAY=$(grep "^WEB_TAG=" .env | cut -d= -f2)
if [ "$DANG_CHAY" != "$CU" ]; then echo "DUNG: WEB_TAG dang la $DANG_CHAY, khong phai $CU"; exit 3; fi
docker image inspect "skv/web-gd2-migrate:$TAG" >/dev/null 2>&1 || docker tag "skv/web-gd2-migrate:$CU" "skv/web-gd2-migrate:$TAG"
D=$(date +%Y%m%d-%H%M)
docker compose exec -T postgres sh -c 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner' > "backup/truoc-$TAG-$D.dump"
ls -la "backup/truoc-$TAG-$D.dump" | awk '{print "sao luu:", $5, $9}'
sed -i "s/^WEB_TAG=.*/WEB_TAG=$TAG/" .env
docker compose --profile tools run --rm -e MEDIA_DIR=/app/media -v /srv/skv/data/caddy/gd2-media:/app/media migrate 2>&1 | grep -E "Migrat|Done|rror" || true
chown 1001:1001 /srv/skv/data/caddy/gd2-media/* 2>/dev/null || true
docker compose up -d web
for i in $(seq 1 60); do
  if docker compose exec -T web wget -qO- http://127.0.0.1:3000/robots.txt >/dev/null 2>&1; then echo "web san sang sau ${i}s"; break; fi
  sleep 1
done
# 02/12: dựng sẵn chỉ mục tìm kiếm để khách tìm đầu tiên không phải chờ.
t0=$(date +%s%N); docker compose exec -T web wget -qO- "http://127.0.0.1:3000/api/tim-nhanh?q=skv" >/dev/null 2>&1 || true; echo "lam nong tim kiem: $(( ($(date +%s%N)-t0)/1000000 )) ms"
ma() { curl -sk -o /dev/null -w '%{http_code}' --max-time 20 --resolve "$1:443:127.0.0.1" "https://$1$2"; }
echo "skv.lighting/ = $(ma skv.lighting /), moi/ = $(ma moi.skv.lighting /), moi/novastar-h2/ = $(ma moi.skv.lighting /novastar-h2/), moi/giai-phap/ = $(ma moi.skv.lighting /giai-phap/), moi/boe-byh015v1-p1-5/ = $(ma moi.skv.lighting /boe-byh015v1-p1-5/)"
docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' | grep gd2
for ten in skv/web-gd2 skv/web-gd2-migrate; do
  docker images "$ten" --format '{{.Repository}}:{{.Tag}}' | grep -v -e ":$TAG$" -e ":$CU$" | xargs -r docker rmi >/dev/null 2>&1 || true
done
docker images --format '{{.Repository}}:{{.Tag}} {{.Size}}' | grep web-gd2
