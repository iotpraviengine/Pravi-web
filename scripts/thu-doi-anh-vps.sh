#!/bin/bash
# Kiểm thử scripts/doi-anh-vps.sh bằng docker/curl GIẢ trong thư mục tạm — không đụng VPS, không cần Docker thật.
#   bash scripts/thu-doi-anh-vps.sh
# Mỗi ca dựng lại /srv/skv-gd2 giả (.env, backup/), chạy script, so mã thoát và trạng thái (.env, lệnh đã gọi).
set -uo pipefail
GOC="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT="$GOC/scripts/doi-anh-vps.sh"
TAM=$(mktemp -d)
trap 'rm -rf "$TAM"' EXIT
mkdir -p "$TAM/bin"

# docker giả: hành vi theo biến GIA_*; ghi mọi lệnh vào $GIA_LOG.
cat > "$TAM/bin/docker" <<'EOF'
#!/bin/bash
echo "docker $*" >> "$GIA_LOG"
case "$*" in
  "image inspect "*) grep -qx "${3}" "$GIA_ANH" ;;
  "compose --profile tools config -q") exit 0 ;;
  *"pg_dump"*) [ "${GIA_DUMP_LOI:-0}" = 1 ] && exit 1; printf 'PGDMP-gia' ;;
  *"pg_restore -l"*) cat >/dev/null; [ "${GIA_RESTORE_LOI:-0}" = 1 ] && exit 1; exit 0 ;;
  *"pg_restore -U"*) cat >/dev/null; echo "RESTORE" >> "$GIA_LOG"; exit 0 ;;
  "compose --profile tools run"*) echo "WEB_TAG_MIGRATE=$WEB_TAG" >> "$GIA_LOG"; [ "${GIA_MIG_LOI:-0}" = 1 ] && { echo "Error: migration hong"; exit 1; }
     [ "${GIA_CO_MIG:-0}" = 1 ] && echo "Migrating: 20261203_000000_thu"; echo "Done."; exit 0 ;;
  *"wget -qO- http://127.0.0.1:3000/robots.txt"*) [ "${GIA_WEB_SAN_SANG:-1}" = 1 ] ;;
  *"wget"*) exit 0 ;;
  "compose up -d web"|"compose stop web") exit 0 ;;
  "stats"*) echo "skv-gd2-web-1 300MiB / 1GiB" ;;
  "images skv/web-gd2 "*|"images skv/web-gd2-migrate "*) grep "^${2}:" "$GIA_ANH" ;;
  "images --format"*) cat "$GIA_ANH" ;;
  "rmi"*) echo "RMI $*" >> "$GIA_LOG" ;;
  *) echo "docker giả không biết lệnh: $*" >&2; exit 99 ;;
esac
EOF
cat > "$TAM/bin/curl" <<'EOF'
#!/bin/bash
if [[ "$*" == *"-w"* ]]; then
  if [ -n "${GIA_LAN_DAU_HONG:-}" ] && [[ "$*" == *"$GIA_LAN_DAU_HONG"* ]] && [ ! -e "$GIA_LOG.da-goi" ]; then touch "$GIA_LOG.da-goi"; printf '000'; exit 28; fi
  [[ "$*" == *"${GIA_HTTP_HONG_TRANG:-@@}"* ]] && { printf '%s' "${GIA_HTTP_MA:-500}"; exit 0; }
  printf '200'
else
  [ "${GIA_NOINDEX:-1}" = 1 ] && echo '<meta name="robots" content="noindex">' || echo '<html>'
fi
EOF
chmod +x "$TAM/bin/docker" "$TAM/bin/curl"

DAT=0; HONG=0
chay() { # $1 tên ca, $2 mã mong đợi, $3 WEB_TAG mong đợi sau khi chạy, rồi tham số script (biến GIA_* đặt trước khi gọi)
  local ten="$1" ma_mong="$2" tag_mong="$3"; shift 3
  local th="$TAM/srv-$DAT-$HONG"; rm -rf "$th"; mkdir -p "$th/backup" "$th/media"
  printf 'WEB_TAG=%s\nSITE_ENV=thu\nPOSTGRES_PASSWORD=x\n' "${GIA_WEB_TAG_DAU:-55094c6-thu}" > "$th/.env"
  export GIA_LOG="$th/lenh.log" GIA_ANH="$th/anh.txt"
  printf '%s\n' "${GIA_DS_ANH[@]}" > "$GIA_ANH"
  [ -n "${GIA_KHOA_PID:-}" ] && { mkdir "$th/.doi-anh.khoa"; echo "$GIA_KHOA_PID" > "$th/.doi-anh.khoa/pid"; }
  PATH="$TAM/bin:$PATH" THU_MUC="$th" MEDIA="$th/media" CHO_GIAY=2 CHO_THU_LAI=0 bash "$SCRIPT" "$@" > "$th/out.txt" 2>&1
  local ma=$? tag; tag=$(grep "^WEB_TAG=" "$th/.env" | cut -d= -f2)
  local ok=1; [ "$ma" = "$ma_mong" ] || ok=0; [ "$tag" = "$tag_mong" ] || ok=0
  if [ -n "${KIEM_THEM:-}" ] && ! eval "$KIEM_THEM"; then ok=0; fi
  if [ $ok = 1 ]; then DAT=$((DAT+1)); echo "ĐẠT   $ten (mã $ma, WEB_TAG=$tag)"
  else HONG=$((HONG+1)); echo "HỎNG  $ten (mã $ma, mong $ma_mong; WEB_TAG=$tag, mong $tag_mong)"; sed 's/^/      /' "$th/out.txt" | tail -8; fi
  [ -d "$th/.doi-anh.khoa" ] && [ -z "${GIA_KHOA_PID:-}" ] && { HONG=$((HONG+1)); echo "HỎNG  $ten: khóa không được gỡ"; }
  unset KIEM_THEM GIA_KHOA_PID GIA_WEB_TAG_DAU
}
DU=(skv/web-gd2:55094c6-thu skv/web-gd2-migrate:55094c6-thu skv/web-gd2:792d2b6-thu skv/web-gd2-migrate:792d2b6-thu skv/web-gd2:fb3d7ae-thu)

printf 'PGDMP' > "$TAM/sao-luu.dump"
GIA_DS_ANH=("${DU[@]}")
KIEM_THEM='grep -q "RMI rmi skv/web-gd2:fb3d7ae-thu" "$GIA_LOG" && grep -q "WEB_TAG_MIGRATE=792d2b6-thu" "$GIA_LOG" && ls "$th"/backup/truoc-792d2b6-thu-*.dump >/dev/null && grep -q "co_migration=0" "$th/out.txt"'
chay "đổi bản thành công (không migration), dọn ảnh thừa, giữ tag cũ" 0 792d2b6-thu 792d2b6-thu 55094c6-thu

KIEM_THEM='grep -q "co_migration=1" "$th/out.txt" && grep -q -- "--quay-lui 55094c6-thu 792d2b6-thu backup/truoc-" "$th/out.txt"'
GIA_CO_MIG=1 chay "có migration: gợi ý quay lui kèm bản sao lưu" 0 792d2b6-thu 792d2b6-thu 55094c6-thu

chay "thiếu tham số" 2 55094c6-thu 792d2b6-thu
chay "tag sai dạng" 2 55094c6-thu "792d2b6" 55094c6-thu
chay "WEB_TAG khác tag đã kiểm (phiên khác vừa đổi)" 3 55094c6-thu 792d2b6-thu 363a9a4-thu

GIA_DS_ANH=(skv/web-gd2:55094c6-thu skv/web-gd2-migrate:55094c6-thu skv/web-gd2:792d2b6-thu)
KIEM_THEM='! grep -q "docker tag" "$GIA_LOG"'
chay "thiếu ảnh migrate đúng tag: dừng, không gắn ảnh cũ" 5 55094c6-thu 792d2b6-thu 55094c6-thu
GIA_DS_ANH=("${DU[@]}")

chay "đuôi tag lạ" 2 55094c6-thu 792d2b6-chin 55094c6-thu
chay "đuôi -chinh trên bản thử" 5 55094c6-thu 792d2b6-chinh 55094c6-thu

KIEM_THEM='! grep -qs "pg_dump" "$GIA_LOG"'
GIA_KHOA_PID=$$ chay "phiên khác đang giữ khóa (pid còn sống)" 4 55094c6-thu 792d2b6-thu 55094c6-thu
GIA_KHOA_PID=999999 chay "khóa cũ của tiến trình đã chết thì gỡ và chạy" 0 792d2b6-thu 792d2b6-thu 55094c6-thu

KIEM_THEM='! grep -q "pg_dump" "$GIA_LOG" && ! grep -q "compose up" "$GIA_LOG"'
chay "--chi-kiem không đổi gì" 0 55094c6-thu --chi-kiem 792d2b6-thu 55094c6-thu

KIEM_THEM='! grep -q "compose up" "$GIA_LOG" && ! ls "$th"/backup/*.dump >/dev/null 2>&1'
GIA_DUMP_LOI=1 chay "pg_dump lỗi: dừng trước migration" 6 55094c6-thu 792d2b6-thu 55094c6-thu
GIA_RESTORE_LOI=1 chay "bản sao lưu đọc lại không được: dừng" 6 55094c6-thu 792d2b6-thu 55094c6-thu

KIEM_THEM='! grep -q "compose up" "$GIA_LOG" && ! grep -q RMI "$GIA_LOG"'
GIA_MIG_LOI=1 chay "migration lỗi: dừng, .env giữ nguyên, web cũ chạy tiếp" 6 55094c6-thu 792d2b6-thu 55094c6-thu

KIEM_THEM='! grep -q RMI "$GIA_LOG" && grep -q -- "--quay-lui 55094c6-thu 792d2b6-thu" "$th/out.txt"'
GIA_WEB_SAN_SANG=0 chay "web không sẵn sàng trong hạn: báo lỗi, không dọn ảnh" 7 792d2b6-thu 792d2b6-thu 55094c6-thu
KIEM_THEM='! grep -q RMI "$GIA_LOG"'
GIA_HTTP_HONG_TRANG=/novastar-h2/ chay "một trang kiểm trả 500: báo lỗi, không dọn ảnh" 8 792d2b6-thu 792d2b6-thu 55094c6-thu
KIEM_THEM='grep -q "(lần 2)" "$th/out.txt" && grep -q RMI "$GIA_LOG"'
GIA_LAN_DAU_HONG=/novastar-h2/ chay "trang dựng nguội: lần đầu 000, thử lại được 200 → vẫn đạt" 0 792d2b6-thu 792d2b6-thu 55094c6-thu
KIEM_THEM='! grep -q RMI "$GIA_LOG"'
GIA_NOINDEX=0 chay "bản thử mất noindex: báo lỗi" 8 792d2b6-thu 792d2b6-thu 55094c6-thu

KIEM_THEM='! grep -q RESTORE "$GIA_LOG"'
GIA_WEB_TAG_DAU=792d2b6-thu chay "quay lui không kèm sao lưu: chỉ đổi ảnh" 0 55094c6-thu --quay-lui 55094c6-thu 792d2b6-thu
KIEM_THEM='grep -q RESTORE "$GIA_LOG" && grep -q "compose stop web" "$GIA_LOG"'
GIA_WEB_TAG_DAU=792d2b6-thu chay "quay lui có sao lưu: dừng web, khôi phục CSDL, về ảnh cũ" 0 55094c6-thu --quay-lui 55094c6-thu 792d2b6-thu "$TAM/sao-luu.dump"
GIA_WEB_TAG_DAU=792d2b6-thu chay "quay lui với sao lưu không tồn tại: dừng" 10 792d2b6-thu --quay-lui 55094c6-thu 792d2b6-thu "$TAM/khong-co.dump"
echo "== $DAT ca đạt, $HONG ca hỏng"
[ $HONG = 0 ]
