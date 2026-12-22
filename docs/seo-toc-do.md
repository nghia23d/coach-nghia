# SEO và tốc độ

Chuẩn viết bài (từ khóa, tiêu đề, mô tả) nằm ở [viet-blog.md](viet-blog.md). File này nói phần kỹ thuật web tự làm.

## SEO
- Mỗi trang: title ≤ 65 ký tự (tự thêm "| Nghĩa PT" khi còn chỗ), description 120–160 (trần 170), 1 thẻ h1, canonical, Open Graph, sitemap, robots.txt.
- **Logo và khung ảnh dùng chung, không in vào ảnh.** Logo duy nhất ở `src/data/logo.mjs` (dùng cho menu, chân trang, khung ảnh, ảnh bìa; `public/assets/favicon.svg` tự sinh lại mỗi lần build). Màu theo `--accent`, `--logo-ink` trong `tokens.css`. Đổi logo hoặc tông màu là cả web đổi theo, không cần tạo lại ảnh.
  - Ảnh trong bài blog tự được bọc khung (viền, vạch màu, logo, chữ "Ảnh minh họa" nếu mô tả ảnh bắt đầu bằng "Ảnh minh họa") ở bước sau build (`khungAnh` trong `astro.config.mjs`); chỉ thấy khi xem bản build, không thấy ở `astro dev`. Ảnh ở trang Kết quả, chứng chỉ, giải thưởng dùng `src/components/Khung.astro`.
  - Ảnh bìa bài (`CoverArt.astro`) dựng bằng HTML: ảnh nền `public/assets/blog/<slug>/nen.webp` (ảnh chụp, không chữ) hoặc ảnh nhân vật + tiêu đề + logo. Riêng ảnh chia sẻ Facebook/Zalo là file `cover.webp` in sẵn chữ: đổi tông thì chạy `CHROME=<đường dẫn Chrome> node tools/anh/tao-anh.mjs --force`.
  - Ảnh chụp minh họa trong bài (thay ảnh bảng/danh sách): tạo bằng AI, gắn bằng `node tools/anh/gan-anh-that.mjs <thư mục PNG> <manifest.jsonl>`; spec ghi `type: "photo"` để `tao-anh.mjs` không vẽ lại.
- Bài blog có thể đặt `seoTitle` (tiêu đề trên Google khi tiêu đề bài dài) và `updated` (ngày sửa nội dung đáng kể: hiện "Cập nhật", vào `dateModified` và `lastmod` của sitemap). Cả hai có trong CMS.
- robots.txt chặn bot huấn luyện AI (GPTBot, ClaudeBot, Google-Extended, CCBot...) nhưng cho bot tìm kiếm của AI (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot) đọc để web được trích dẫn trong câu trả lời của ChatGPT, Claude, Perplexity. Không làm llms.txt: Google nói AI Overviews không dùng, đa số AI cũng không đọc.
- Khi web còn khóa mật khẩu (`tools/khoa-web.mjs`), Google và AI không đọc được nội dung, SEO chưa có tác dụng.
- JSON-LD: Person (mọi trang), WebSite (trang chủ), BreadcrumbList (blog, danh mục, bài), BlogPosting + FAQPage (bài viết, lấy từ mục "Câu hỏi thường gặp"), FAQPage (hỏi đáp trang chủ).
- Phân trang blog có rel prev/next. Chạy `npm run build && npm run seo` trước khi deploy.

## Tốc độ (tự động khi build)
- `tools/anh/toi-uu-build.mjs` (gọi trong `astro.config.mjs`) xử lý mọi `<img>` trỏ vào `/assets/`, kể cả ảnh mới thêm qua CMS: tạo bản 160/480/720/960px + `srcset`/`sizes`, gắn `width/height`, `loading="lazy"`, `decoding="async"`, nền màu chủ đạo của ảnh làm chỗ giữ. Ảnh muốn tải ngay thì ghi `loading="eager"` hoặc `fetchpriority="high"`; muốn cỡ riêng thì ghi `sizes` (vd. `PostCard.astro`). Bản nhỏ lưu cache ở `tools/anh/.cache/build/`.
- `?v=` của file trong `/assets/` là mã theo nội dung từng file: chỉ file đổi mới bắt khách tải lại. `version.json` vẫn theo lần build để trang tự tải lại khi có bản mới.
- Chuyển trang: tải trước HTML các link đang hiện (`prefetch` trong `astro.config.mjs`). Đã bỏ `speculationrules` (dựng sẵn cả trang chạy ngầm): trên điện thoại thật có lúc bấm không ăn, không đáng đánh đổi. Không dùng `@view-transition` và không cho ảnh/khối trượt khi cuộn (trên điện thoại trông như bị lắc); ảnh lazy được tải sớm 1,5 màn hình (`anh-som.js`).
- Font chỉ nạp gói latin + tiếng Việt (bỏ latin-ext, trùng chữ "đ"). Không preload font: đo thấy làm chữ hiện chậm hơn ~100ms.
