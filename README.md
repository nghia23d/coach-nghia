# Nghĩa PT: web PT cho dân văn phòng

Web giới thiệu PT Lê Trọng Nghĩa (hơn 10 năm lập trình viên AI, giờ làm PT): trang chủ, bảng giá, blog 10 danh mục, công cụ miễn phí. Astro 7, web tĩnh, không có backend. Toàn bộ tiếng Việt.

- Web đang chạy (GitHub Pages): https://nghia23d.github.io/coach-nghia/
- Repo (public): https://github.com/nghia23d/coach-nghia

## Chạy

```bash
npm install
npm run dev          # http://localhost:4321
npm run build        # ra dist/
npm run preview      # xem bản vừa build
npm run kiem-tra     # bài blog: số từ, ảnh, nguồn, link nội bộ (thêm <slug> để kiểm một bài); 182 dáng người của công cụ cơ thể
npm run seo          # mọi trang đã build: title, description, h1, canonical, alt, JSON-LD (chạy sau build)
npm run deploy       # build + đẩy lên nhánh gh-pages, web cập nhật sau khoảng 1 phút
```

Bản mới bị hỏng: `git revert <commit>` trên `main` rồi `npm run deploy` lại.

Đẩy `main` lên GitHub **không** làm web đổi; phải chạy `npm run deploy`. Vừa sửa bằng CMS thì `git pull` trước. `npm run deploy` build với đường dẫn gốc `/coach-nghia/`, nên muốn xem `dist/` trên máy sau đó phải `npm run build` lại.

## Tài liệu

| Cần gì | Đọc |
|---|---|
| Quy tắc cho AI, việc hay làm sửa ở đâu | [CLAUDE.md](CLAUDE.md) |
| Viết bài blog | [docs/viet-blog.md](docs/viet-blog.md), mẫu [docs/mau-bai-viet.md](docs/mau-bai-viet.md) |
| Ảnh: tạo, thay, thêm dáng nhân vật | [docs/anh.md](docs/anh.md) |
| Gu màu, chữ, hiệu ứng đã chốt | [docs/thiet-ke.md](docs/thiet-ke.md) |
| SEO kỹ thuật, tốc độ | [docs/seo-toc-do.md](docs/seo-toc-do.md) |
| Công cụ Phân tích cơ thể, nhân vật | [docs/cong-cu-co-the.md](docs/cong-cu-co-the.md) |
| Chấm điểm giao diện toàn web | [docs/cham-diem/web.md](docs/cham-diem/web.md) |
| Điểm từng bài blog | `docs/cham-diem/<danh-muc>.md` |
| Lưu khách vào Google Sheet, trang quản trị | [integrations/google-sheets/README.md](integrations/google-sheets/README.md) |

## Mục lục: cái gì nằm ở đâu

### Dùng chung mọi trang

| Phần | File |
|---|---|
| SĐT, Zalo, Facebook, Instagram, khu vực, menu, link Google Sheet | `src/config.mjs`; SĐT còn hai chỗ viết cứng, xem `CLAUDE.md`. Đổi số Zalo thì tạo lại mã QR ở trang Liên hệ: `uv run --with segno python -c "import segno; segno.make('https://zalo.me/<số>', micro=False).save('public/assets/qr-zalo.svg', dark='#0b1130', border=0, omitsize=True, xmldecl=False)"` |
| Head, SEO, font, CSP | `src/layouts/Base.astro` (thêm script ngoài thì thêm tên miền vào thẻ Content-Security-Policy) |
| Menu, chân trang | `src/components/Header.astro`, `Footer.astro`; menu điện thoại: `src/scripts/nav.js` |
| Màu, bo góc | `src/styles/tokens.css`; font: `src/styles/fonts.css`; nền sao: `public/assets/sao.svg` |
| CSS | `src/styles/`: `base`, `layout`, `pages`, `blog`, `tools`, `home/<Section>`; breakpoint chung ở `responsive.css` |
| JS | `src/scripts/main.js` gọi từng module; module tự thoát nếu trang không có phần tử của nó |
| Icon | `src/components/Icon.astro` |
| Khối "Chưa thấy câu của bạn?" cạnh mục hỏi đáp | `src/components/HoiThem.astro` |

### Trang chủ, theo thứ tự từ trên xuống
Ghép ở `src/pages/index.astro`. Mỗi mục có component `src/components/home/<Tên>.astro` và CSS `src/styles/home/<Tên>.css`.

| Mục | Component | Dữ liệu |
|---|---|---|
| Đầu trang | `Hero` | |
| Cảnh cuộn "10 năm tích tụ" | `Scan` + `scripts/scan.js` | chữ viết trong component |
| Chọn chỗ đang khó chịu → bài sửa | `Pains` + `scripts/home.js` | `trang-chu.json` → `pains`; bài tập: `FIX` trong `giao-an.js` |
| Tuần đầu, bạn cầm ba tờ này | `TuanDau` | chữ nằm ngay trong component; số liệu chép từ bản giáo án mẫu của `/cong-cu/giao-an/` (link ở cuối mục), đổi công thức giáo án thì sửa theo |
| Gói tập | `Programs` | `trang-chu.json` → `programs`; giá: `bang-gia.json` |
| Bảng "Tự tập / Tập cùng mình" | `SoSanh` | chữ viết trong component |
| Về Nghĩa | `Coach` | `trang-chu.json` → `coach` |
| Kết quả | `KetQua` | chỉ hiện khi có học viên thật hoặc giải thưởng thật; sáu lộ trình mẫu nằm ở `/ket-qua/` (`story.json`, có ghi minh họa) |
| Bài viết mới | `Posts` + `scripts/track.js` | `src/content/blog/` |
| Hỏi đáp | `Faq` | `hoi-dap.json` |
| Lời mời cuối trang, form | `Cta` | |

`Story`, `Method` trong cùng thư mục thuộc trang `/gioi-thieu/`.

### Các trang khác

| Trang | Code (`src/pages/`) | Dữ liệu (`src/data/`) |
|---|---|---|
| `/gioi-thieu/` | `gioi-thieu.astro` | `trang-chu.json` → `story`, `method` |
| `/ket-qua/` trước/sau, chứng chỉ | `ket-qua.astro`, `components/Compare.astro`; biểu đồ mẫu đầu trang: `components/BieuDoMau.astro` + `styles/bieu-do.css` | `ket-qua.json` (dữ liệu thật), `story.json` (mẫu) |
| `/bang-gia/` | `bang-gia.astro`, `scripts/bang-gia.js` | `bang-gia.json`; công thức ở `gia.js`. Điện thoại có hai tab Kèm 1-1 / Coaching online (`#bgChia`, bảng `PHAN` trong script), bảng tự tính giá đóng sẵn (class `dong`) |
| `/pt-phu-nhuan/` trang SEO theo khu vực | `pt-phu-nhuan.astro` | giá từ `gia.js`; bản đồ 8km: `components/KhuVuc.astro` + `styles/khu-vuc.css` (ranh giới quận rút gọn từ OCHA/geoBoundaries) |
| `/lien-he/` | `lien-he.astro`, `scripts/lead.js` | gửi Google Sheet, chưa nối thì mở Zalo |
| `/blog/` (8 bài/trang), danh mục, bài viết | `blog/`, `components/BlogIndex.astro`, `PostCard.astro` | `src/content/blog/*.md`, `categories.json`, `blog.js` |
| `/cong-cu/` | `cong-cu/index.astro` | danh sách: `tools.js` |
| `/cong-cu/giao-an/` giáo án 3/6/9 tháng, PDF | `cong-cu/giao-an.astro`, `scripts/giao-an.js`, `scripts/calc.js` | `giao-an.js` |
| `/cong-cu/bai-tap/` thư viện bài tập | `cong-cu/bai-tap.astro` | `giao-an.js` (EX), `bai-tap.json` (cách tập) |
| `/cong-cu/co-the/`, `tdee`, `bmi`, `mo-co-the` | `components/BodyTool.astro` | xem [docs/cong-cu-co-the.md](docs/cong-cu-co-the.md) |
| `/cong-cu/1rm/` | `cong-cu/1rm.astro` | |
| `/admin/` chăm sóc khách (mã `ADMIN_KEY`) | `admin.astro`, `scripts/admin.js` | Google Sheet |
| `/ban-quyen/`, `/quyen-rieng-tu/`, 404, robots.txt | cùng tên | |

### Thêm một công cụ mới vào `/cong-cu/`
1. Một dòng trong `src/data/tools.js` (`id`, `href`, `icon`, `name`, `text`).
2. Trang `src/pages/cong-cu/<id>.astro` dùng `components/ToolPage.astro`, chép theo `1rm.astro`.
3. Hàm tính trả về `{ nodes, summary }`, thêm vào `{ body, orm }` trong `src/scripts/tools.js`; công thức thuần đặt ở `calc.js`.
4. Hình trên thẻ: một nhánh theo `id` trong `components/ToolCard.astro` và `.is-<id>` trong `styles/cong-cu.css`.

Tên dễ nhầm: `src/data/tools.js` là danh sách công cụ, `src/scripts/tools.js` là phần tính toán; `styles/tools.css` cho trang từng công cụ, `cong-cu.css` cho trang danh sách; `styles/moi.css` là dải mời liên hệ (dưới kết quả công cụ, cuối trang blog, cuối trang PT Phú Nhuận).

### Ngoài `src/`
`tools/` lệnh tạo ảnh và kiểm tra · `scripts/` deploy · `brand/` ảnh gốc · `public/assets/` ảnh web dùng · `integrations/` Google Apps Script · `.pages.yml` cấu hình CMS.

## Sửa nội dung bằng CMS (không cần code)
Vào https://app.pagescms.org, đăng nhập GitHub, chọn repo. Lưu = commit vào `main`; sau đó `git pull && npm run deploy`.

- **Bài viết blog**: điền tiêu đề, mô tả, danh mục, nội dung. Ảnh bìa để trống thì web tự ghép. Bài tạo bằng CMS chưa có `tools/anh/specs/<slug>.json` nên `npm run kiem-tra` sẽ báo thiếu; web vẫn build và deploy được, bổ sung spec sau theo `docs/viet-blog.md`.
- **Lộ trình mẫu** (`story.json`): không phải học viên thật, luôn ghi là minh họa.
- **Kết quả & chứng chỉ** (`ket-qua.json`): học viên thật, chứng chỉ, giải thưởng. Học viên chỉ hiện khi tích "đã đồng ý".
- **Bảng giá** (`bang-gia.json`): thẻ gói tập, trang bảng giá và trang PT Phú Nhuận tự lấy theo. Riêng câu hỏi về giá trong `hoi-dap.json` là chữ viết tay, đổi giá thì sửa cả câu đó.
- **Hỏi đáp & cam kết** (`hoi-dap.json`).

## Deploy phụ và khóa web
- **Cloudflare Pages** (bản dự phòng): `npm run deploy:cf`, lần đầu cần `npx wrangler login`. Header ở `public/_headers`.
- **Khóa bằng mật khẩu**: đang tắt từ 15/12/2026. Bật: đổi tên `.mat-khau.tat` thành `.mat-khau` (một dòng, đã gitignore, repo public nên không bao giờ commit) rồi deploy. Tắt: đổi tên lại rồi deploy. Ảnh trong `/assets/` không bị khóa. Khi khóa, Google không đọc được web. Cách làm ở đầu file `tools/khoa-web.mjs`.

## Việc tiếp theo
1. Ảnh thật của Nghĩa cho đầu trang và trang Về Nghĩa.
2. Học viên trước/sau, chứng chỉ, huy chương thật vào `ket-qua.json`.
3. Nối Google Sheet: làm theo `integrations/google-sheets/README.md`, dán URL vào `sheetEndpoint`.
4. Tên miền riêng: sửa `SITE.url`, `scripts/deploy.sh`, `SITE_URL_DEFAULT` trong `Code.gs`.
