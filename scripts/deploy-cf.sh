#!/usr/bin/env bash
# Build và đưa web lên Cloudflare Pages (web ở gốc "/", không cần BASE_PATH). Chạy: npm run deploy:cf
# Lần đầu trên máy: npx wrangler login (mở trình duyệt), hoặc đặt CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID.
# Cloudflare giữ mọi bản cũ, nên ai đang mở trang lúc deploy vẫn tải được CSS/JS cũ.
set -euo pipefail
PROJECT="${CF_PROJECT:-nghia-pt}"
export WRANGLER_HIDE_BANNER=true
SITE_URL="${SITE_URL:-https://$PROJECT.pages.dev}" npx astro build
node tools/khoa-web.mjs dist # có file .mat-khau thì khóa web bằng mật khẩu
npx -y wrangler@latest pages deploy dist --project-name "$PROJECT" --branch main --commit-dirty=true
