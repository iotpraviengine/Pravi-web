#!/bin/bash
# Đổi ảnh web bản thử moi.skv.lighting trên VPS (bản siết 03/12/2026).
#
# Dùng (trên VPS, sudo):
#   bash doi-anh-vps.sh <tag mới> <tag đang chạy đã kiểm>              đổi bản, ví dụ: 792d2b6-thu 55094c6-thu
#   bash doi-anh-vps.sh --chi-kiem <tag mới> <tag đang chạy đã kiểm>   chỉ kiểm điều kiện, không đổi gì
#   bash doi-anh-vps.sh --quay-lui <tag muốn quay về> <tag đang chạy> [<bản sao lưu .dump>]
#        quay về ảnh cũ; bản đang chạy có migration thì PHẢI kèm bản sao lưu để khôi phục CSDL (xem "Quay lui").
#
# Trước khi chạy (trên máy):
#   1. bash scripts/kiem-truoc-deploy.sh <tag đang chạy> [commit đích] — rà MỌI commit giữa hai bản, không chỉ tính năng vừa làm.
#   2. bash scripts/dong-anh-docker.sh thu → đóng CẢ HAI ảnh skv/web-gd2:<tag> và skv/web-gd2-migrate:<tag>.
#   3. docker save | gzip, scp, docker load trên VPS. Có migration: chạy thử trên bản sao CSDL trước.
#
# Script dừng (mã thoát ≠ 0, không làm tiếp) khi: thiếu/sai tham số (2); phiên khác đang deploy — khóa (4); WEB_TAG khác tag
# đã kiểm (3); thiếu ảnh web hoặc ảnh migrate đúng tag — KHÔNG tự gắn ảnh cũ thành tag mới, đuôi tag khác SITE_ENV, compose
# không hợp lệ, thiếu chỗ trống (5); sao lưu hỏng hoặc migration lỗi (6); web không sẵn sàng trong hạn (7); trang kiểm không
# trả 200 hoặc sai noindex (8). Kiểm thử bằng docker giả: bash scripts/thu-doi-anh-vps.sh.
#
# Quay lui:
#   - Bản mới KHÔNG có migration (log ghi co_migration=0): --quay-lui <tag cũ> <tag mới> — chỉ đổi ảnh, CSDL giữ nguyên.
#   - Bản mới CÓ migration: ảnh cũ có thể không chạy được với schema mới → --quay-lui <tag cũ> <tag mới> <bản sao lưu> dừng
#     web, khôi phục CSDL từ bản sao lưu trước deploy (pg_restore --clean, một giao dịch), rồi bật ảnh cũ. MỌI dữ liệu ghi sau
#     lúc sao lưu sẽ mất (yêu cầu báo giá, bài/sản phẩm sửa; ảnh tải lên còn tệp trong media nhưng mất bản ghi) — xem bảng
#     yeu_cau_bao_gia trước khi quay lui.
#   - Migration lỗi giữa chừng: .env chưa đổi, web cũ vẫn chạy. Migration đã xong trước đó (mỗi cái một giao dịch) vẫn giữ →
#     ảnh cũ có thể gặp schema mới. Đọc log, sửa rồi chạy lại; hoặc --quay-lui <tag đang chạy> <tag đang chạy> <bản sao lưu>.
#
# Ghi lại mỗi lần chạy vào KHOA-CLAUDE.md (máy). Log chi tiết: backup/doi-anh-<tag>-<giờ>.log trên VPS.
set -Eeuo pipefail

THU_MUC=${THU_MUC:-/srv/skv-gd2}
MEDIA=${MEDIA:-/srv/skv/data/caddy/gd2-media}
CHO_GIAY=${CHO_GIAY:-90}          # hạn chờ web sẵn sàng (giây)
MIEN_MOI=${MIEN_MOI:-moi.skv.lighting}
TRANG_KIEM=${TRANG_KIEM:-"/ /san-pham/ /novastar-h2/ /giai-phap/ /boe-byh015v1-p1-5/"}

loi() { echo "DUNG ($1): $2" >&2; exit "$1"; }

CHE_DO=doi
case "${1:-}" in
  --chi-kiem) CHE_DO=kiem; shift ;;
  --quay-lui) CHE_DO=quaylui; shift ;;
esac
[ $# -ge 2 ] || loi 2 "thiếu tham số — xem đầu script"
TAG="$1"; CU="$2"; DUMP="${3:-}"
[[ "$TAG" =~ ^[0-9a-f]{7,40}-(thu|chinh)$ ]] || loi 2 "tag '$TAG' không đúng dạng <commit>-thu|chinh"
[[ "$CU" =~ ^[0-9a-f]{7,40}-(thu|chinh)$ ]] || loi 2 "tag '$CU' không đúng dạng <commit>-thu|chinh"

cd "$THU_MUC"
umask 077
D=$(date +%Y%m%d-%H%M%S)
mkdir -p backup

# Khóa: hai phiên không deploy cùng lúc. mkdir là thao tác nguyên tử; khóa của tiến trình đã chết thì gỡ.
KHOA="$THU_MUC/.doi-anh.khoa"
if ! mkdir "$KHOA" 2>/dev/null; then
  PID_CU=$(cat "$KHOA/pid" 2>/dev/null || true)
  if [ -n "$PID_CU" ] && kill -0 "$PID_CU" 2>/dev/null; then
    loi 4 "phiên khác đang deploy (pid $PID_CU, từ $(cat "$KHOA/luc" 2>/dev/null || echo '?'))"
  fi
  echo "Gỡ khóa cũ của tiến trình đã dừng (pid ${PID_CU:-?})"
  rm -rf "$KHOA"; mkdir "$KHOA" || loi 4 "không lấy được khóa"
fi
echo $$ > "$KHOA/pid"; date '+%F %T' > "$KHOA/luc"
trap 'rm -rf "$KHOA"' EXIT

LOG="backup/doi-anh-$TAG-$D.log"
exec > >(tee -a "$LOG") 2>&1
echo "== $CHE_DO $TAG (đang chạy theo kiểm: $CU) lúc $D"

DANG_CHAY=$(grep "^WEB_TAG=" .env | cut -d= -f2 || true)
SITE_ENV=$(grep "^SITE_ENV=" .env | cut -d= -f2 || true)
[ "$DANG_CHAY" = "$CU" ] || loi 3 "WEB_TAG đang là ${DANG_CHAY:-?}, không phải $CU (phiên khác vừa đổi?)"

kiem_anh() { docker image inspect "$1" >/dev/null 2>&1 || loi 5 "thiếu ảnh $1 trên VPS — đóng và docker load đủ cả ảnh web lẫn migrate"; }

cho_web() {
  local i
  for i in $(seq 1 "$CHO_GIAY"); do
    if docker compose exec -T web wget -qO- http://127.0.0.1:3000/robots.txt >/dev/null 2>&1; then echo "web sẵn sàng sau ${i}s"; return 0; fi
    sleep 1
  done
  return 1
}

ma() { local c; c=$(curl -sk -o /dev/null -w '%{http_code}' --max-time 20 --resolve "$1:443:127.0.0.1" "https://$1$2" 2>/dev/null) || true; echo "${c:-000}"; }

kiem_http() {
  local hong=0 m p ni lan
  for p in $TRANG_KIEM; do
    # Lượt đầu sau khi bật có thể hết giờ vì trang dựng nguội (03/12 08:45: /novastar-h2/ 000 rồi 200) → thử lại tối đa 3 lần.
    for lan in 1 2 3; do
      m=$(ma "$MIEN_MOI" "$p")
      [ "$m" = 200 ] && break
      [ "$lan" = 3 ] || sleep "${CHO_THU_LAI:-3}"
    done
    echo "  $MIEN_MOI$p = $m$([ "$lan" != 1 ] && echo " (lần $lan)" || true)"
    [ "$m" = 200 ] || hong=1
  done
  ni=$(curl -sk --max-time 20 --resolve "$MIEN_MOI:443:127.0.0.1" "https://$MIEN_MOI/" 2>/dev/null | grep -c 'noindex' || true)
  ni=${ni:-0}
  echo "  noindex trên trang chủ: $ni (thu cần ≥1, chinh cần 0)"
  if [ "$SITE_ENV" = thu ] && [ "$ni" -lt 1 ]; then hong=1; fi
  if [ "$SITE_ENV" = chinh ] && [ "$ni" -ne 0 ]; then hong=1; fi
  echo "  skv.lighting/ (WordPress, chỉ theo dõi) = $(ma skv.lighting /)"
  return $hong
}

doi_env() { sed -i "s/^WEB_TAG=.*/WEB_TAG=$1/" .env; grep -q "^WEB_TAG=$1$" .env || loi 9 "không ghi được WEB_TAG=$1 vào .env"; }

# ---------------------------------------------------------------- quay lui
if [ "$CHE_DO" = quaylui ]; then
  # Ở chế độ này: TAG = tag muốn quay về, CU = tag đang chạy.
  kiem_anh "skv/web-gd2:$TAG"
  if [ -n "$DUMP" ]; then
    [ -s "$DUMP" ] || loi 10 "không thấy bản sao lưu $DUMP"
    docker compose exec -T postgres pg_restore -l < "$DUMP" >/dev/null || loi 10 "bản sao lưu $DUMP đọc không được"
    echo "Dừng web, khôi phục CSDL từ $DUMP (mất dữ liệu ghi sau lúc sao lưu)"
    docker compose stop web
    docker compose exec -T postgres sh -c 'exec pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner --single-transaction' < "$DUMP" \
      || loi 11 "khôi phục CSDL lỗi — web đang dừng, CSDL giữ trạng thái trước lệnh (một giao dịch); xử lý tay"
  else
    echo "Không kèm bản sao lưu: chỉ đổi ảnh, CSDL giữ nguyên (chỉ đúng khi bản $CU không có migration)."
  fi
  doi_env "$TAG"
  docker compose up -d web
  cho_web || loi 7 "web $TAG không sẵn sàng sau ${CHO_GIAY}s khi quay lui — xem docker compose logs web"
  kiem_http || loi 8 "đã quay về $TAG nhưng có trang kiểm không đạt"
  echo "QUAY LUI XONG: WEB_TAG=$TAG"
  exit 0
fi

# ---------------------------------------------------------------- kiểm điều kiện (cả --chi-kiem và đổi bản)
[ "${TAG##*-}" = "$SITE_ENV" ] || loi 5 "đuôi tag ${TAG##*-} khác SITE_ENV=${SITE_ENV:-?} trong .env"
kiem_anh "skv/web-gd2:$TAG"
kiem_anh "skv/web-gd2-migrate:$TAG"
kiem_anh "skv/web-gd2:$CU"   # còn ảnh cũ để quay lui
WEB_TAG="$TAG" docker compose --profile tools config -q || loi 5 "compose không hợp lệ với WEB_TAG=$TAG"
TRONG=$(df -Pk backup | awk 'NR==2{print $4}')
[ "${TRONG:-0}" -gt 1048576 ] || loi 5 "còn dưới 1 GB trống cho sao lưu"
echo "Điều kiện đạt: có ảnh web + migrate $TAG, còn ảnh cũ $CU, SITE_ENV=$SITE_ENV, trống $((TRONG/1024)) MB"
if [ "$CHE_DO" = kiem ]; then echo "CHI KIEM: không đổi gì"; exit 0; fi

# ---------------------------------------------------------------- sao lưu
DUMP="backup/truoc-$TAG-$D.dump"
docker compose exec -T postgres sh -c 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner' > "$DUMP.tam" || loi 6 "pg_dump lỗi"
[ -s "$DUMP.tam" ] || loi 6 "bản sao lưu rỗng"
docker compose exec -T postgres pg_restore -l < "$DUMP.tam" >/dev/null || loi 6 "bản sao lưu đọc lại không được"
mv "$DUMP.tam" "$DUMP"
echo "sao lưu: $DUMP ($(wc -c < "$DUMP") byte)"
cp .env "backup/env-truoc-$TAG-$D"

# ---------------------------------------------------------------- migration: ảnh migrate của tag MỚI, .env chưa đổi
MLOG="backup/migrate-$TAG-$D.log"
set +e
WEB_TAG="$TAG" docker compose --profile tools run --rm -e MEDIA_DIR=/app/media -v "$MEDIA:/app/media" migrate > "$MLOG" 2>&1
MA_MIG=$?
set -e
grep -E "Migrat|Done|rror" "$MLOG" || true
[ "$MA_MIG" -eq 0 ] || loi 6 "migration lỗi (mã $MA_MIG) — .env CHƯA đổi, web cũ $CU vẫn chạy. Log: $MLOG. Sao lưu: $DUMP"
if grep -qE "Migrating:|Migrated:" "$MLOG"; then CO_MIG=1; else CO_MIG=0; fi
echo "co_migration=$CO_MIG"
chown 1001:1001 "$MEDIA"/* 2>/dev/null || true

# ---------------------------------------------------------------- đổi web
doi_env "$TAG"
docker compose up -d web
GOI_Y="quay lui: bash doi-anh-vps.sh --quay-lui $CU $TAG"
if [ "$CO_MIG" = 1 ]; then GOI_Y="$GOI_Y $DUMP (có migration: khôi phục CSDL, mất dữ liệu ghi sau lúc sao lưu)"; fi
cho_web || loi 7 "web $TAG không sẵn sàng sau ${CHO_GIAY}s — $GOI_Y"

# Dựng sẵn chỉ mục tìm kiếm để khách tìm đầu tiên không phải chờ (lỗi chỉ cảnh báo).
t0=$(date +%s%N)
if docker compose exec -T web wget -qO- "http://127.0.0.1:3000/api/tim-nhanh?q=skv" >/dev/null 2>&1; then
  echo "làm nóng tìm kiếm: $(( ($(date +%s%N)-t0)/1000000 )) ms"
else
  echo "CẢNH BÁO: làm nóng tìm kiếm lỗi"
fi

echo "Kiểm trang:"
kiem_http || loi 8 "có trang kiểm không đạt trên bản $TAG — $GOI_Y"
docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' | grep gd2 || true

# ---------------------------------------------------------------- dọn ảnh: chỉ sau khi mọi kiểm đã đạt; giữ tag mới + tag cũ
for ten in skv/web-gd2 skv/web-gd2-migrate; do
  docker images "$ten" --format '{{.Repository}}:{{.Tag}}' | grep -v -e ":$TAG$" -e ":$CU$" | xargs -r docker rmi >/dev/null 2>&1 || true
done
docker images --format '{{.Repository}}:{{.Tag}} {{.Size}}' | grep web-gd2 || true
echo "XONG: WEB_TAG=$TAG (co_migration=$CO_MIG). $GOI_Y"
