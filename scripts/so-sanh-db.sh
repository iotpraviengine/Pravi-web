#!/bin/bash
# So hai DB Postgres trên máy (docker/dev.yml) theo từng bảng: số dòng + băm nội dung. In các bảng khác nhau.
#   bash scripts/so-sanh-db.sh <db trước> <db sau>
# Dùng ở ngày chuyển, bước 4d (docs/ngay-chuyen.md): xem lần nhập cuối đổi những bảng nào trước khi đẩy lên VPS.
# Diễn tập 08/12: chỉ khác tai_lieu (updated_at), tai_lieu_rels (thứ tự id), _tai_lieu_v, _tai_lieu_v_rels (+57 phiên bản).
set -euo pipefail
cd "$(dirname "$0")/.."
[ $# -eq 2 ] || { echo "Dùng: $0 <db trước> <db sau>"; exit 2; }
PG="docker compose -f docker/dev.yml exec -T postgres"
TAM=$(mktemp -d); trap 'rm -rf "$TAM"' EXIT
SQL="select string_agg(format('select %L t, count(*) n, md5(coalesce(string_agg(md5(x::text), '''' order by md5(x::text)), '''')) h from %I x', tablename, tablename), ' union all ') from pg_tables where schemaname = 'public' \gset
:string_agg"
for d in "$1" "$2"; do
  [[ "$d" =~ ^[a-z_0-9]+$ ]] || { echo "Tên DB không hợp lệ: $d"; exit 2; }
  printf '%s\n' "$SQL" | $PG psql -U skv -d "$d" -tA -F ' ' -v ON_ERROR_STOP=1 -f - | sort > "$TAM/$d"
done
echo "bảng  dòng_trước -> dòng_sau  (chỉ bảng khác nội dung)"
join -a1 -a2 -e '-' -o 0,1.2,1.3,2.2,2.3 "$TAM/$1" "$TAM/$2" | awk '$3 != $5 { print $1, $2, "->", $4; n++ } END { print (n+0) " bảng khác" }'
