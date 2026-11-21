#!/bin/bash
# Dựng DB PHÁT HÀNH sạch trên máy tính (Fable rà tổng thể 21/11, mục chặn 1): DB thử `skv` lẫn dữ liệu thử (yêu cầu báo giá
# của e2e, tài khoản fixture, nhật ký, trang cổng thử) nên KHÔNG được dump lên VPS. Script này dựng một DB mới từ trắng:
#   migrate → danh mục URL → nhập WordPress (Phase 3 + 5) → sườn nhóm → gán hãng → kiểm sạch → (tuỳ chọn) quét URL → pg_dump.
#
#   bash scripts/dung-db-phat-hanh.sh [ten_db] [--quet]
# Cần: Postgres + MariaDB tạm đang chạy (docker compose -f docker/dev.yml --profile nhap up -d postgres mariadb-nhap) và dump
# WordPress mới nhất đã nạp (npm run nhap:wp -- --dump <tệp>). Không đụng DB `skv` đang dùng để thử.
# Kết quả: du-lieu/phat-hanh/<ten_db>-<ngày giờ>.dump (pg_dump -Fc) — tệp này lên VPS ở T091, không có tài khoản nào
# (tạo quản trị viên trên VPS bằng scripts/tao-quan-tri.ts).
set -euo pipefail
cd "$(dirname "$0")/.."
DB=skv_phat_hanh
QUET=0
for a in "$@"; do
  case "$a" in
    --quet) QUET=1 ;;
    -*) echo "Không hiểu tham số $a"; exit 1 ;;
    *) DB=$a ;;
  esac
done
# Codex P8 lượt 3: chỉ dựng (và xoá trước khi dựng) DB có tên bắt đầu bằng skv_phat_hanh — không bao giờ xoá nhầm DB khác.
[[ "$DB" =~ ^skv_phat_hanh[a-z0-9_]{0,30}$ ]] || { echo "Tên DB phải bắt đầu bằng skv_phat_hanh: $DB"; exit 1; }
PG="docker compose -f docker/dev.yml exec -T postgres"
docker ps --format '{{.Names}}' | grep -q mariadb-nhap || { echo "MariaDB tạm chưa chạy: docker compose -f docker/dev.yml --profile nhap up -d mariadb-nhap"; exit 1; }

# Chuỗi kết nối: lấy từ .env.local, chỉ đổi tên DB (không in ra).
GOC=$(grep -E '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d '"\r')
[ -n "$GOC" ] || { echo "Không thấy DATABASE_URL trong .env.local"; exit 1; }
DATABASE_URL=$(printf '%s' "$GOC" | sed -E "s#/[A-Za-z0-9_]+([?]|$)#/$DB\1#")
export DATABASE_URL
[ "$DATABASE_URL" != "$GOC" ] || { echo "Không đổi được tên DB trong DATABASE_URL"; exit 1; }
# Không gửi email, không chạy vòng quét email trong lúc nhập.
export TAT_QUET_EMAIL=1

BAT_DAU=$(date +%s)
buoc() { echo; echo "== $(date '+%H:%M:%S') $*"; }

buoc "Tạo DB trắng $DB"
$PG dropdb -U skv --if-exists "$DB"
$PG createdb -U skv "$DB"

buoc "Migration"
npx payload migrate

buoc "Danh mục URL"
npm run danh-muc-url

buoc "Nhập sản phẩm (Phase 3)"
npm run nhap:wp -- --nhap thuong-hieu,nhom,san-pham,da-soat,tai-lieu,chuyen-huong
buoc "Nhập bài, trang, công trình (Phase 5)"
npm run nhap:wp -- --nhap chuyen-muc,trang,bai-viet,cong-trinh,chuyen-huong-bai,tai-lieu-bai
buoc "Sườn nhóm"
npm run nhap:wp -- --nhap suon
buoc "Gán hãng theo danh mục hãng"
npx tsx scripts/gan-hang-theo-danh-muc.ts --ghi

buoc "Kiểm sạch"
SQL="select 'nguoi_dung', count(*) from nguoi_dung union all select 'yeu_cau_bao_gia', count(*) from yeu_cau_bao_gia
 union all select 'cong_thu', count(*) from cong_thu union all select 'san_pham', count(*) from san_pham
 union all select 'bai_viet', count(*) from bai_viet union all select 'duong_dan', count(*) from duong_dan
 union all select 'chuyen_huong', count(*) from chuyen_huong"
$PG psql -U skv -d "$DB" -tA -F ' ' -c "$SQL" | tee /dev/stderr | awk '$1 ~ /^(nguoi_dung|yeu_cau_bao_gia|cong_thu)$/ && $2 != 0 { bad=1 } END { exit bad }' \
  || { echo "DB phát hành còn dữ liệu thử (tài khoản / yêu cầu báo giá / trang cổng thử) — dừng."; exit 1; }

if [ "$QUET" = 1 ]; then
  buoc "Quét URL trên DB phát hành (máy chủ tạm cổng 3012)"
  PORT=3012 npx next start -p 3012 > du-lieu/bao-cao/phat-hanh-server.log 2>&1 &
  SV=$!
  trap 'kill $SV 2>/dev/null || true' EXIT
  for _ in $(seq 1 60); do curl -sf -o /dev/null http://127.0.0.1:3012/robots.txt && break; sleep 1; done
  npm run quet:url -- --goc http://127.0.0.1:3012 --moi-truong thu
fi

buoc "Xuất bản sao"
mkdir -p du-lieu/phat-hanh
RA="du-lieu/phat-hanh/$DB-$(date +%Y%m%d-%H%M).dump"
$PG pg_dump -U skv -d "$DB" -Fc --no-owner > "$RA"
echo "Xong sau $(( ($(date +%s) - BAT_DAU) / 60 )) phút: $RA ($(du -h "$RA" | cut -f1))"
