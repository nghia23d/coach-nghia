#!/usr/bin/env bash
# Build và đưa web lên GitHub Pages qua nhánh gh-pages. Chạy: npm run deploy.
# Chạy: npm run deploy   → đẩy bản build lên nhánh gh-pages (GitHub Pages)
# Giữ lại file CSS/JS của các bản trước, để ai đang mở trang lúc deploy không bị mất giao diện.
set -euo pipefail
OWNER=nghia23d
REPO=coach-nghia
URL="https://github.com/$OWNER/$REPO.git"
# Chạy trong GitHub Actions: đẩy bằng token của workflow
if [ -n "${GITHUB_TOKEN:-}" ]; then
  URL="https://x-access-token:${GITHUB_TOKEN}@github.com/$OWNER/$REPO.git"
  export GIT_AUTHOR_NAME=deploy-bot GIT_COMMITTER_NAME=deploy-bot GIT_AUTHOR_EMAIL=deploy-bot@users.noreply.github.com GIT_COMMITTER_EMAIL=deploy-bot@users.noreply.github.com
fi

SITE_URL="https://$OWNER.github.io" BASE_PATH="/$REPO" npx astro build
node tools/khoa-web.mjs dist # có file .mat-khau thì khóa web bằng mật khẩu
OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT # xóa bản sao gh-pages tạm (~100MB mỗi lần deploy)
if git clone -q --depth 1 --branch gh-pages "$URL" "$OUT" 2>/dev/null; then :; else
  git -C "$OUT" init -q -b gh-pages
fi
# Xóa HTML cũ (trang đã bỏ, hoặc chưa khóa) rồi chép bản mới; CSS/JS/ảnh cũ vẫn giữ
find "$OUT" -name "*.html" -not -path "*/.git/*" -delete
cp -R dist/. "$OUT"
touch "$OUT/.nojekyll"
cd "$OUT"
git add -A
git commit -qm "Deploy $(date '+%Y-%m-%d %H:%M')" || { echo "Không có gì thay đổi."; exit 0; }
git push -q "$URL" gh-pages
echo "Đã đưa lên: https://$OWNER.github.io/$REPO/"
