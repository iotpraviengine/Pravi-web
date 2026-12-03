#!/bin/bash
# Rà mọi commit giữa bản đang chạy và bản sắp đưa lên, TRƯỚC khi đóng ảnh / chạy scripts/doi-anh-vps.sh.
#   bash scripts/kiem-truoc-deploy.sh <commit-dang-chay> [commit-dich, mặc định HEAD]
# Ví dụ: WEB_TAG trên moi là 55094c6-thu → bash scripts/kiem-truoc-deploy.sh 55094c6
# In: danh sách commit (kể cả của phiên khác), migration mới, thay đổi collection / payload-types / package, thay đổi chưa commit.
# Mã thoát: 0 = không có migration mới; 1 = CÓ migration mới (phải sao lưu + duyệt quay lui có khôi phục dump); 2 = tham số sai.
set -euo pipefail
cu="${1:-}"; dich="${2:-HEAD}"
[ -n "$cu" ] || { echo "Cách dùng: $0 <commit-dang-chay> [commit-dich]" >&2; exit 2; }
cu="${cu%-thu}"; cu="${cu%-chinh}"
git rev-parse --verify -q "$cu^{commit}" >/dev/null || { echo "Không có commit $cu" >&2; exit 2; }
git rev-parse --verify -q "$dich^{commit}" >/dev/null || { echo "Không có commit $dich" >&2; exit 2; }
git merge-base --is-ancestor "$cu" "$dich" || { echo "CẢNH BÁO: $cu không phải tổ tiên của $dich (nhánh rẽ) — đưa lên sẽ MẤT commit chỉ có ở bản đang chạy." >&2; }

echo "== Commit từ $cu đến $dich ($(git rev-list --count "$cu..$dich") commit):"
git log --format='  %h %an %ad  %s' --date=format:'%d/%m %H:%M' "$cu..$dich"

mig=$(git diff --name-only --diff-filter=A "$cu" "$dich" -- 'src/migrations/*.ts' | grep -v '/index.ts$' || true)
echo; echo "== Migration mới:"
if [ -n "$mig" ]; then
  for f in $mig; do
    echo "  $f  (commit $(git log --format=%h -1 "$cu..$dich" -- "$f"))"
    # Dòng chú thích nói về down (hoàn lại được hay không) để người duyệt biết quay lui có cần dump không.
    git show "$dich:$f" | grep -iE 'down (không|khong)|không hoàn lại|irreversible' | head -2 | sed 's/^/      /' || true
  done
else echo "  (không có)"; fi

echo; echo "== Collection / global / payload-types / package / migrations index:"
git diff --stat "$cu" "$dich" -- src/collections src/globals src/payload-types.ts src/payload.config.ts package.json package-lock.json src/migrations/index.ts | sed 's/^/  /' || true
[ -n "$(git diff --name-only "$cu" "$dich" -- src/collections src/globals src/payload-types.ts src/payload.config.ts package.json package-lock.json)" ] || echo "  (không đổi)"

echo; echo "== Thay đổi chưa commit (không nằm trong ảnh đóng từ commit $dich):"
git status --short --untracked-files=no | sed 's/^/  /'
[ -n "$(git status --short --untracked-files=no)" ] || echo "  (sạch)"

echo; echo "== Tổng số file đổi: $(git diff --name-only "$cu" "$dich" | wc -l)"
if [ -n "$mig" ]; then
  echo "KẾT LUẬN: CÓ migration. doi-anh-vps.sh sẽ sao lưu trước; quay lui phải kèm khôi phục dump (mất dữ liệu ghi sau lúc sao lưu)."
  exit 1
fi
echo "KẾT LUẬN: không có migration mới; quay lui chỉ cần đổi lại WEB_TAG."
