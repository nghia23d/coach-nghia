# Nghĩa PT: web PT cho dân văn phòng

Web giới thiệu PT Lê Trọng Nghĩa (hơn 10 năm lập trình viên AI, giờ làm PT): landing kể chuyện, blog 9 danh mục, công cụ miễn phí (giáo án 3/6/9 tháng, phân tích cơ thể có hình người, thư viện bài tập, 1RM), trang kết quả và liên hệ. Astro 7, web tĩnh, deploy GitHub Pages. Toàn bộ tiếng Việt.

- Web: https://nghia23d.github.io/coach-nghia/
- Repo: https://github.com/nghia23d/coach-nghia

## Chạy

```bash
npm install
npm run dev          # http://localhost:4321
npm run build        # ra dist/
npm run deploy       # build + đẩy lên nhánh gh-pages (web cập nhật sau ~1 phút). Sau khi sửa bằng CMS cũng phải chạy lệnh này (GitHub Actions đang bị khóa do vấn đề thanh toán tài khoản GitHub)
npm run kiem-tra     # kiểm tra bài blog: số từ, ảnh, nguồn, link nội bộ
npm run seo          # rà SEO mọi trang đã build: title, description, h1, canonical, alt, JSON-LD (chạy sau build)
npm run anh          # tạo ảnh blog từ tools/anh/specs/*.json (thêm --force để tạo lại hết)
npm run nhan-vat     # tạo ảnh nhân vật Gym Nghĩa
npm run bai-tap      # ảnh + clip động tác (mp4) cho giáo án và /cong-cu/bai-tap/ (cần ffmpeg)
node tools/anh/doi-mau.mjs --tat-ca <hue_cũ>   # đổi màu nhấn cũ trong mọi ảnh sang ACCENT_HUE (vd. --tat-ca 145)
```

Các lệnh tạo ảnh cần Chrome. Nếu Playwright chưa có trình duyệt: `npx playwright-core install chromium`, hoặc đặt `CHROME=<đường dẫn Chrome>`.

## Mục lục: cái gì nằm ở đâu

| Mục trên web | Đường dẫn | Code | Dữ liệu / nội dung |
|---|---|---|---|
| Thông tin chung (SĐT, Zalo, Facebook, Instagram, menu, Google Sheet) | mọi trang | `src/config.mjs` | |
| Khung trang (head, SEO, font) | mọi trang | `src/layouts/Base.astro` | |
| Menu trên, chân trang, thanh liên hệ mobile | mọi trang | `src/components/Header.astro`, `Footer.astro` | `NAV` trong `config.mjs` |
| Trang chủ | `/` | `src/pages/index.astro` ghép các section trong `src/components/home/` | `src/data/trang-chu.json` |
| · Hero + đồng hồ "đã ngồi" + code | | `home/Hero.astro`, `scripts/home.js` | |
| · Chọn vấn đề (đau lưng, mỏi cổ…) | | `home/Pains.astro`, `scripts/home.js` | `pains` |
| · Câu chuyện git log (cuộn ngang) | | `home/Story.astro`, `scripts/track.js` | `story` |
| · Một ngày hai phiên bản | | `home/Day.astro`, `scripts/home.js` | `day` |
| · Cách làm 4 bước | | `home/Method.astro` | `method`, `never` |
| · Gói tập | | `home/Programs.astro` | `programs` |
| · Công cụ, Blog (slider), FAQ, CTA | | `home/Tools.astro`, `Posts.astro`, `Faq.astro`, `Cta.astro` | `faq` |
| Bảng giá: chọn mục tiêu, kéo số buổi/tuần và số tháng → giá đổi ngay, bảng giá đầy đủ | `/bang-gia/` | `src/pages/bang-gia.astro`, `scripts/bang-gia.js`, `styles/bang-gia.css`, tính giá ở `src/data/gia.js` (dùng chung cho thẻ Gói tập, FAQ trang PT Phú Nhuận) | `src/data/bang-gia.json` |
| Về Nghĩa | `/gioi-thieu/` | `src/pages/gioi-thieu.astro` | |
| Kết quả, trước/sau, chứng chỉ, giải thưởng | `/ket-qua/` | `src/pages/ket-qua.astro`, `components/Compare.astro`, `scripts/compare.js` | `src/data/ket-qua.json` |
| Blog: danh sách (12 bài/trang), danh mục, bài viết | `/blog/`, `/blog/trang/<n>/`, `/blog/<danh-muc>/`, `/blog/<slug>/` | `src/pages/blog/index.astro`, `trang/[page].astro`, `[slug].astro`, `components/BlogIndex.astro`, `Pager.astro`, `data/blog.js`, `components/BlogList.astro`, `PostCard.astro`, `scripts/article.js` | `src/content/blog/*.md`, `src/data/categories.json` |
| Ảnh blog (bìa có nhân vật, infographic, ảnh động tác) | `/assets/blog/<slug>/` | `tools/anh/tao-anh.mjs` | `tools/anh/specs/<slug>.json` |
| Banner mạng xã hội (slider trang chủ đã bỏ 22/12/2026, ảnh web-* không còn dùng trên web) | `/assets/banner/web-*.webp` (cũ), `brand/banner/` (mạng xã hội) | `tools/banner/tao-banner.mjs`, chạy `npm run banner` | chữ nằm trong mảng `BANNERS`; ảnh gốc ở `brand/anh-goc/` (nguồn: `NGUON.md`) |
| Cảnh cuộn "10 năm tích tụ" ở trang chủ (ảnh AI, 7 khung) | `/assets/anh/tich-tu-0..6.webp` | ảnh gốc `brand/tich-tu/f0..f6.png` (Codex, sửa từ f0 để giữ khung hình), `npm run nap-anh`; chữ, vị trí "lỗi" trên người: `src/components/home/Scan.astro`; hiệu ứng: `src/scripts/scan.js` | — |
| Nhân vật Nghĩa PT (ảnh AI theo ảnh thật) | `/assets/nhan-vat/` | `tools/nhan-vat/nap-anh-ai.mjs` (`npm run nap-anh`); ảnh gốc ở `brand/nhan-vat-ai/` | danh sách dáng + danh mục: `src/data/nhan-vat.json` (dùng chung cho web, CMS, tạo ảnh bìa) |
| Ảnh bìa tự ghép (bài không có cover) | thẻ bài, đầu bài | `components/CoverArt.astro`, `data/pose.js` | `pose` trong frontmatter |
| Công cụ: trang chung | `/cong-cu/` | `src/pages/cong-cu/index.astro` | |
| Giáo án 3/6/9 tháng (form nhiều bước → giáo án + PDF) | `/cong-cu/giao-an/` | `src/pages/cong-cu/giao-an.astro`, `scripts/giao-an.js`, `scripts/calc.js` | `src/data/giao-an.js` (bài tập, ngày tập, giai đoạn, thực đơn) |
| Phân tích cơ thể (hình người 2D, % mỡ, BMI, FFMI, TDEE & macro, dáng mục tiêu) | `/cong-cu/co-the/`; link cũ `/tdee/`, `/bmi/`, `/mo-co-the/` dùng chung công cụ, tiêu đề riêng cho SEO | `components/BodyTool.astro`, `scripts/body-figure.js` (vẽ hình, số đo, mục tiêu; tự kiểm tra: `node src/scripts/body-figure.js`), `scripts/body-tool.js` (thanh kéo, chuyển hình), `scripts/body-3d.js` (người 3D three.js, chỉ tải khi có WebGL2, không thì giữ hình 2D), `scripts/tools.js` (phân tích), `scripts/calc.js`. Mô hình 3D: `node tools/3d/build.mjs` (MakeHuman CC0: lưới, target, ảnh da thật, tóc, lông mày, lông mi → `public/assets/3d/`; lần đầu tải gói tài nguyên ~280 MB vào `tools/3d/.cache`, đã gitignore); ảnh 3D cho thẻ và og: `CHROME=… node tools/3d/snap.cjs` khi web chạy ở cổng 4329, rồi `node tools/anh/og-co-the.mjs` | |
- Hình 3D già theo tuổi: target `tuoi-male`/`tuoi-female` (old − young của MakeHuman; thân giảm một nửa, nam giảm thêm ở cằm, má, quanh miệng), ba lớp da trẻ → trung niên (`da-*-trung`) → lớn tuổi (`da-*-gia`, đã cân màu), nét mặt theo tuổi và tóc bạc từ thái dương vẽ trong shader. Đường cong theo tuổi nằm trong `set()` của `src/scripts/body-3d.js`; đã qua 18 lượt Codex chấm (5,7 → 9,0).
| Liên hệ (form → Google Sheet hoặc Zalo) | `/lien-he/` | `src/pages/lien-he.astro`, `scripts/lead.js` | |
| Trang quản trị chăm sóc khách (đăng nhập bằng ADMIN_KEY) | `/admin/` | `src/pages/admin.astro`, `scripts/admin.js`, `styles/admin.css` | Google Sheet qua Apps Script |
| Lưu khách hàng, đếm lượt tạo giáo án | Google Sheet | `integrations/google-sheets/Code.gs` | xem `integrations/google-sheets/README.md` |
| Sửa nội dung không cần code | app.pagescms.org | `.pages.yml` | blog, kết quả, chứng chỉ |
| Màu, font, bo góc | | `src/styles/tokens.css` | |
| CSS theo khu vực | | `src/styles/base.css`, `layout.css`, `home/<Section>.css`, `blog.css`, `tools.css`, `pages.css`; breakpoint chung ở `responsive.css` | |
| JS | | `src/scripts/main.js` gọi từng module; module tự thoát nếu trang không có phần tử của nó | |
| Hướng dẫn viết bài + **chuẩn SEO**, chấm điểm | | `docs/viet-blog.md`, mẫu bài `docs/mau-bai-viet.md` | điểm từng bài: `docs/cham-diem/<danh-muc>.md` |

## Sửa nội dung bằng CMS (không cần code)
Vào https://app.pagescms.org, đăng nhập GitHub, chọn repo. Lưu = commit vào main; sau đó `git pull && npm run deploy` để lên web. Trang `/admin/` có lối tắt.
- **Kết quả & chứng chỉ** (`src/data/ket-qua.json`): hành trình của Nghĩa, học viên trước/sau, chứng chỉ, giải thưởng. Học viên chỉ hiện khi tích "đã đồng ý". Có học viên đồng ý hoặc có giải thưởng thì trang chủ tự hiện mục "Kết quả thật" (`KetQua.astro`); chưa có thì ẩn, không dùng ảnh minh họa ở trang chủ.
- **Bảng giá** (`src/data/bang-gia.json`): giá buổi lẻ, các mức số buổi/tuần, mốc giá theo số tháng cam kết (giá mỗi tháng ghi đúng thứ tự mức số buổi), mục tiêu gợi ý, quyền lợi, lưu ý. Thẻ Gói tập và trang PT Phú Nhuận tự lấy giá từ đây; riêng câu FAQ giá trong `hoi-dap.json` là chữ viết tay, đổi giá thì sửa cả câu đó.
- **Hỏi đáp & cam kết** (`src/data/hoi-dap.json`): FAQ trang chủ (cũng là FAQPage cho SEO) và 3 dòng cam kết dưới gói tập.
- **Bài viết blog**: như mục dưới.

## Thêm bài viết mới (không cần tạo ảnh)
1. Vào Pages CMS → Bài viết blog → Thêm. Điền tiêu đề, mô tả, danh mục, nội dung.
2. **Ảnh bìa**: chọn một dáng ở ô "Ảnh nhân vật cho bìa" (danh sách trong `src/data/nhan-vat.json`), hoặc để trống để web tự chọn dáng hợp danh mục. Web tự ghép ảnh nhân vật + tiêu đề, không cần chạy lệnh tạo ảnh.
3. Muốn ảnh bìa có chữ "in sẵn" (đẹp hơn khi chia sẻ Facebook): thêm `tools/anh/specs/<slug>.json` có mục `cover` (có thể ghi `"pose": "squat"`), chạy `npm run anh`, rồi điền `cover: /assets/blog/<slug>/cover.webp`.
4. Thêm dáng nhân vật mới: tạo ảnh (ChatGPT/Codex, theo nhân vật mẫu `brand/nhan-vat-ai/ref.webp`), lưu `brand/nhan-vat-ai/nv-<ten>.webp`, chạy `npm run nap-anh`, thêm 1 dòng vào `src/data/nhan-vat.json`.

## SEO
- Mỗi trang: title ≤ 60–65 ký tự (tự thêm "| Nghĩa PT" khi còn chỗ), description 120–170, 1 thẻ h1, canonical, Open Graph, sitemap, robots.txt.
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

## Khóa web bằng mật khẩu (tạm thời)
- Có file `.mat-khau` (1 dòng, đã gitignore, KHÔNG commit vì repo public) thì `npm run deploy` / `npm run deploy:cf` mã hóa mọi trang HTML (ChaCha20, khóa sinh từ mật khẩu bằng PBKDF2; giải mã đồng bộ ngay trong `<head>` rồi `document.write` vào luồng đọc, nên trang mở bằng khóa đã nhớ hiện y như trang thường, không nháy, không mất CSS) qua `tools/khoa-web.mjs`. Người xem nhập đúng 1 lần, các trang khác tự mở. Trang khóa có `noindex`.
- **Hiện đang mở, không khóa** (từ 15/12/2026): mật khẩu cất ở `.mat-khau.tat` (đã gitignore). Muốn khóa lại: đổi tên file thành `.mat-khau` rồi deploy.
- Gỡ khóa: xóa `.mat-khau` rồi deploy lại. Đổi mật khẩu: sửa file rồi deploy (máy nào cũng phải nhập lại).
- Ảnh trong `/assets/` không bị khóa (ai có đúng đường dẫn vẫn mở được). Mã nguồn trên GitHub vẫn đọc được chừng nào repo còn public.

## Deploy lên Cloudflare Pages
`npm run deploy:cf` (build ở gốc "/", khóa nếu có `.mat-khau`, đẩy lên project `nghia-pt`). Lần đầu trên máy cần `npx wrangler login`. Header cache và bảo mật ở `public/_headers`.

## Thiết kế
- Màu (22/12/2026, ở `src/styles/tokens.css`): nền than `#12151B`, xanh trầm `--accent #4468CC` cho nút, `--block #273F80` cho mảng lớn (chỉ đầu trang chủ và khối cuối trang), đào `--warm #FFB86B` chỉ cho thứ đáng chú ý nhất mỗi trang (badge "Thay đổi rõ nhất", viền khi chọn). Chủ web đã chê: xanh tươi `#2458F2` (chói), lime, cam, teal, nền sáng.
- Ảnh nhân vật ở `public/assets/nhan-vat/` là ảnh **trong suốt**: đặt lên nền nào cũng được, thêm class `.nv-o` nếu cần ô nền xanh. Bản lớn ở `brand/nhan-vat-cat/`. Tạo ảnh mới: tách nền bằng `tools/nhan-vat/cat-nen.m` (macOS Vision) rồi làm sạch viền bằng `khu-vien.py`. Ánh đèn trong ảnh cảnh và ảnh bìa: `tools/anh/doi-neon.py` (giữ cây và đồ ăn đúng màu).
- `src/data/story.json` là **lộ trình mẫu theo mục tiêu**, không phải học viên thật. Có học viên thật thì đưa vào `ket-qua.json`.
- Bài tập: dữ liệu ở `src/data/giao-an.js` (EX, FIX), độ khó 1–5 sao ở `KHO` (thiếu là build báo lỗi). Clip: free-exercise-db (Unlicense) ghép 2 tư thế, hoặc video CC0 gymatlas-media (bảng `VIDEO`, `CUT` trong `tools/anh/bai-tap.mjs`).
- Mobile không có thanh liên hệ dính đáy (chủ web thấy phiền), đừng thêm lại.
- Tiêu đề: Archivo 800 rộng 112% (`src/styles/font/`, đã cắt còn chữ Latin + tiếng Việt), viết thường. Chữ thường: Be Vietnam Pro.
- Hiệu ứng: mỗi trang tối đa một chuyển động tự chạy (trang chủ: đồng hồ "đã ngồi" đếm lên một lần), còn lại chỉ chạy khi người xem bấm hoặc cuộn. Chủ web chê hiệu ứng nhiều, đừng thêm viền sáng, thẻ nghiêng, chữ chạy, banner tự trượt.
- Nhân vật Gym Nghĩa ghép từ Open Peeps (CC0): đeo kính, dáng thon. Ảnh động tác: free-exercise-db (Unlicense).

## Việc tiếp theo
1. **Ảnh thật của Nghĩa**: thay nhân vật ở hero, trang Về Nghĩa; điền ảnh trước/sau, chỉ số vào `ket-qua.json`.
2. **Chứng chỉ, huy chương**: thêm vào `ket-qua.json` (qua Pages CMS).
3. **Link Facebook, Instagram** vào `src/config.mjs`.
4. **Giá gói tập**: hiện ghi "báo qua Zalo" ở `home/Programs.astro`.
5. **Google Sheet**: làm theo `integrations/google-sheets/README.md`, dán URL vào `sheetEndpoint`.
6. **Trang quản trị**: đã có bản cơ bản ở `/admin/`. Có thể thêm: lịch check-in hằng tuần cho khách đang tập, ghi số đo theo buổi, nhắc qua email.
7. **Tiếng Anh**: route `/en/`, dịch trang chủ và bài nổi bật.
8. **Tên miền riêng**: mua tên miền, trỏ về GitHub Pages hoặc Cloudflare Pages, sửa `SITE.url`.
9. **Nhân vật cơ bắp hơn**: cần họa sĩ vẽ riêng hoặc khóa API tạo ảnh; Open Peeps không có thân cơ bắp.
