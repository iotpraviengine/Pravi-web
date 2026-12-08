#!/bin/bash
# Xuất mọi yêu cầu báo giá từ một mốc giờ ra CSV — quay lui ngày chuyển, bước 2 (docs/ngay-chuyen.md). Chạy trên VPS:
#   sudo bash xuat-yeu-cau-bao-gia.sh '<mốc giờ VN, dạng 2026-12-20 21:00>' [db, mặc định skv]
# Tệp ra: /srv/skv-gd2/backup/yeu-cau-tu-<mốc>-<db>.csv (root 600). Có số điện thoại khách: không đưa vào git, không dán vào
# chat; gửi sales bằng email đính kèm. Diễn tập 08/12 trên bản sao moi_thu: 0,3 giây.
set -euo pipefail
cd "${THU_MUC:-/srv/skv-gd2}"
MOC="${1:-}"; DB="${2:-skv}"
[[ "$MOC" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}\ [0-9]{2}:[0-9]{2}$ ]] || { echo "Mốc dạng 'YYYY-MM-DD HH:MM' (giờ Việt Nam)"; exit 2; }
[[ "$DB" =~ ^[a-z_0-9]+$ ]] || { echo "Tên DB không hợp lệ"; exit 2; }
umask 077
mkdir -p backup
RA="backup/yeu-cau-tu-$(echo "$MOC" | tr ' :' '_-')-$DB.csv"
TU="(timestamp '$MOC' at time zone 'Asia/Ho_Chi_Minh')"
P="docker compose exec -T postgres psql -U skv -d $DB -v ON_ERROR_STOP=1"
T0=$(date +%s.%N)
$P -c "\copy (
  select id as ma, to_char(thoi_diem at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI') as thoi_diem,
         ho_ten, so_dien_thoai, email_khach, loai_cong_trinh, dien_tich, khi_nao_can, san_pham, so_luong, moi_truong, khu_vuc,
         mo_ta, trang_gui, trang_thai, email_da_gui, email_lan_thu, email_loi_cuoi
  from yeu_cau_bao_gia where thoi_diem >= $TU order by thoi_diem) to stdout with csv header" > "$RA"
TONG=$($P -tAc "select count(*) from yeu_cau_bao_gia where thoi_diem >= $TU")
CHUA=$($P -tAc "select count(*) from yeu_cau_bao_gia where thoi_diem >= $TU and not coalesce(email_da_gui, false)")
echo "Xuất $TONG yêu cầu (chưa gửi được email: $CHUA) → $(pwd)/$RA ($(echo "$(date +%s.%N) - $T0" | bc) s)"
