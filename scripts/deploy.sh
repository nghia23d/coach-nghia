#!/usr/bin/env bash
# Build và đưa web lên GitHub Pages qua nhánh gh-pages (không cần GitHub Actions).
# Chạy: npm run deploy   → web cập nhật sau ~1 phút tại https://nghia23d.github.io/lop-hoc-hong-nhung/
# Giữ lại file CSS/JS của các bản trước, để ai đang mở trang lúc deploy không bị mất giao diện.
set -euo pipefail
OWNER=nghia23d
REPO=coach-nghia
URL="https://github.com/$OWNER/$REPO.git"

SITE_URL="https://$OWNER.github.io" BASE_PATH="/$REPO" npx astro build
OUT=$(mktemp -d)
if git clone -q --depth 1 --branch gh-pages "$URL" "$OUT" 2>/dev/null; then :; else
  git -C "$OUT" init -q -b gh-pages
fi
cp -R dist/. "$OUT"
touch "$OUT/.nojekyll"
cd "$OUT"
git add -A
git commit -qm "Deploy $(date '+%Y-%m-%d %H:%M')" || { echo "Không có gì thay đổi."; exit 0; }
git push -q "$URL" gh-pages
echo "Đã đưa lên: https://$OWNER.github.io/$REPO/"
