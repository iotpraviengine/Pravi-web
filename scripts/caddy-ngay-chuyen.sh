#!/bin/bash
# Tạo và kiểm các bản Caddyfile cho ngày chuyển (T093, docs/ngay-chuyen.md). CHỈ TẠO TỆP + VALIDATE, không nạp Caddy thật.
#   sudo bash caddy-ngay-chuyen.sh [thư mục ra, mặc định /tmp/caddy-ngay-chuyen]
# Đọc /srv/skv/conf/Caddyfile, ghi ra:
#   doi-cho   snippet (skv_gd2) dời lên ngay trước khối skv.lighting — chưa đổi gì về hành vi (Caddy chỉ import được snippet
#             khai báo TRƯỚC chỗ dùng; bản 21/11 khai báo sau → đổi một dòng như ghi chú cũ sẽ bị từ chối, diễn tập 08/12).
#   chuyen    doi-cho + khối skv.lighting: import skv_gd2, thêm HSTS 1 năm + Permissions-Policy (WordPress đang gửi hai header
#             này qua skv_site; skv_gd2 không có).
#   khoa      chuyen + /api/bao-gia trả 503 kèm hotline (quay lui bước 1: tắt nhận form = mốc khóa).
#   quaylui   khối skv.lighting về import skv_site (= doi-cho).
# Validate từng bản trong container caddy dùng một lần (--network none, chứng chỉ chỉ đọc). Bản nào không hợp lệ → mã thoát 1.
# Nạp một bản (KHÔNG dùng `caddy reload --config /etc/caddy/Caddyfile`: container có thể đang thấy tệp cũ — xem tài liệu):
#   docker cp <tệp> skv-caddy-1:/tmp/Caddyfile.moi && docker exec skv-caddy-1 caddy reload --config /tmp/Caddyfile.moi --adapter caddyfile
#   cat <tệp> > /srv/skv/conf/Caddyfile      (giữ tệp máy chủ khớp bản đang chạy cho lần khởi động lại sau)
set -uo pipefail
GOC=${GOC:-/srv/skv/conf/Caddyfile}
TLS=${TLS:-/srv/skv/conf/tls}
ANH=${ANH:-caddy:2-alpine}
RA=${1:-/tmp/caddy-ngay-chuyen}
HOTLINE=${HOTLINE:-0968 240 789}
mkdir -p "$RA"; cd "$RA"
cp "$GOC" goc

# Đếm dòng `import <snippet>` trong khối skv.lighting của một tệp.
dem_import() { awk -v s="	import $2" '/^skv\.lighting \{$/{b=1} b && $0==s{n++} b && /^}$/{b=0} END{print n+0}' "$1"; }
if [ "$(dem_import goc skv_gd2)" -ge 1 ]; then
  echo "Khối skv.lighting ĐANG import skv_gd2 (đã chuyển) — chỉ tạo quaylui/khoa từ bản này."
  cp goc chuyen
else
  awk '/^\(skv_gd2\) \{$/{b=1} b{print; if($0=="}") exit}' goc > snippet
  [ "$(head -1 snippet)" = "(skv_gd2) {" ] && [ "$(tail -1 snippet)" = "}" ] || { echo "DỪNG: không tách được snippet (skv_gd2)"; exit 2; }
  if awk '/^\(skv_gd2\) \{$/{s=NR} /^skv\.lighting \{$/{k=NR} END{exit !(s && k && s < k)}' goc; then
    cp goc doi-cho                                     # snippet đã nằm trước khối skv.lighting
  else
    awk '/^\(skv_gd2\) \{$/{b=1} b{if($0=="}") b=0; next} {print}' goc |
      awk -v f=snippet '/^skv\.lighting \{$/{while((getline l < f)>0) print l; print ""} {print}' > doi-cho
  fi
  [ "$(dem_import doi-cho skv_site)" = 1 ] || { echo "DỪNG: khối skv.lighting không có đúng một dòng import skv_site"; exit 2; }
  sed '/^skv\.lighting {/,/^}/ s/^\timport skv_site$/\theader Strict-Transport-Security "max-age=31536000"\n\theader Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=()"\n\timport skv_gd2/' doi-cho > chuyen
fi

TEL=$(echo "$HOTLINE" | tr -d ' ')
cat > khoa-form.txt <<EOF
	# KHOA FORM (quay lui ngay chuyen): /api/bao-gia tra 503 + hotline, khong luu yeu cau moi
	@khoaFormHtml {
		path /api/bao-gia /api/bao-gia/
		header Content-Type application/x-www-form-urlencoded*
	}
	handle @khoaFormHtml {
		header Content-Type "text/html; charset=utf-8"
		header Cache-Control no-store
		respond \`<!doctype html><html lang="vi"><meta charset="utf-8"><title>Tạm ngừng nhận form</title><p>Web đang bảo trì, tạm ngừng nhận form. Vui lòng gọi hoặc nhắn Zalo <a href="tel:$TEL">$HOTLINE</a>.</p></html>\` 503
	}
	@khoaForm path /api/bao-gia /api/bao-gia/
	handle @khoaForm {
		header Content-Type "application/json; charset=utf-8"
		header Cache-Control no-store
		respond \`{"ok":false,"loi":"Web đang bảo trì, tạm ngừng nhận form. Vui lòng gọi hoặc nhắn Zalo $HOTLINE."}\` 503
	}
EOF
awk -v f=khoa-form.txt '/^skv\.lighting \{$/{b=1} b && /^\timport skv_gd2$/{while((getline l < f)>0) print l; b=0} {print}' chuyen > khoa
sed '/^skv\.lighting {/,/^}/ { /^\theader Strict-Transport-Security "max-age=31536000"$/d; /^\theader Permissions-Policy /d; s/^\timport skv_gd2$/\timport skv_site/ }' chuyen > quaylui

loi=0
for f in doi-cho chuyen khoa quaylui; do
  [ -f "$f" ] || continue
  T=$(date +%s.%N)
  kq=$(docker run --rm --network none --memory 128m -v "$RA/$f":/etc/caddy/Caddyfile:ro -v "$TLS":/etc/caddy/tls:ro "$ANH" \
        caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1 | grep -E 'Valid configuration|"error"' | tail -1)
  printf '%-8s %s (%.1f s)\n' "$f" "${kq:-không rõ}" "$(echo "$(date +%s.%N) - $T" | bc)"
  case "$kq" in "Valid configuration") ;; *) loi=1 ;; esac
done
echo "Tệp ở $RA. So: diff goc chuyen; diff chuyen khoa"
exit $loi
