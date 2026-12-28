# Ảnh: loại nào, nằm đâu, làm sao tạo

Mọi lệnh tạo ảnh cần Chrome. Playwright chưa có trình duyệt thì chạy `npx playwright-core install chromium`, hoặc đặt `CHROME=<đường dẫn Chrome>`.

| Ảnh | Nằm ở | Nguồn, lệnh |
|---|---|---|
| Nhân vật Nghĩa PT (ảnh AI theo ảnh thật, nền trong suốt) | `public/assets/nhan-vat/` | gốc `brand/nhan-vat-ai/`, đã tách nền ở `brand/nhan-vat-cat/`; `npm run nap-anh` |
| Cảnh "10 năm tích tụ" (7 khung) | `public/assets/anh/tich-tu-0..6.webp` | gốc `brand/tich-tu/f0..f6.png`; `python3 tools/anh/canh-tich-tu.py` (tóc về nâu, nền xanh đêm; vùng tóc khoanh bằng mặt nạ `brand/tich-tu/toc0..6.png`, đổi tóc ở `f*.png` thì vẽ lại mặt nạ). `npm run nap-anh` nạp màu gốc, chạy xong phải chạy lại lệnh này |
| Ghế văn phòng sau lưng Nghĩa ở đầu trang chủ | `public/assets/anh/ghe.webp` (nền trong suốt) | vẽ bằng AI; vị trí ở `.hero-ghe` trong `src/styles/home/Hero.css` |
| Ảnh bìa bài blog | web tự ghép lúc build | `components/CoverArt.astro` + `pose` trong bài + `src/data/nhan-vat.json` |
| Ảnh bìa đồ vật theo chủ đề (75 bài, nền xanh đêm, không người) | `public/assets/blog/<slug>/nen.webp` | danh sách `tools/anh/bia-do-vat.txt`; `python3 tools/anh/bia-do-vat.py` (cách chạy ở đầu file) |
| Ảnh nhỏ ở danh sách bài (cắt sát vật, nâng sáng) | `public/assets/blog/<slug>/nho.webp` | có `nen.webp` mới thì chạy `npm run bia-nho`; đổi `nen.webp` cũ thì `npm run bia-nho -- --lam-lai` |
| Người mẫu minh họa ở "Sáu lộ trình mẫu" (người AI, không có thật) | `public/assets/anh/mau-{bung,ban,gay,bo}.webp`, ô tròn thêm `-tron` | gắn trong `src/data/story.json`; luôn để `minhHoa: true` |
| Ảnh nền đầu trang con trên máy tính | `public/assets/anh/phong-tap.webp`; trang blog dùng `ban-trua.webp` | `.page-ph`, `.ph-trua` trong `src/styles/base.css` |
| Ảnh trong bài blog (bảng, cột, các bước, động tác) | `public/assets/blog/<slug>/` | `tools/anh/specs/<slug>.json`; `npm run anh` |
| Ảnh động tác trong bài (bắt đầu, kết thúc) | `public/assets/dong-tac/<mã bài>-1.webp`, `-2.webp` | `python3 tools/anh/dong-tac.py`; mã bài lấy từ spec `type: "exercise"`. Lúc build, `khungAnh` trong `astro.config.mjs` thay ảnh ghép sẵn chữ bằng hai ảnh này và chữ thật. Ảnh ghép trong `blog/<slug>/` chỉ còn cho CMS xem trước |
| Ảnh chụp minh họa trong bài (ảnh AI) | như trên | `node tools/anh/gan-anh-that.mjs <thư mục PNG> <manifest.jsonl>`; trong spec ghi `type: "photo"` để `npm run anh` không vẽ đè |
| Ảnh và clip động tác | `public/assets/bai-tap/` | `npm run bai-tap` (cần ffmpeg; thêm `-- --lam-lai` để dựng lại hết clip); nguồn free-exercise-db (Unlicense) hoặc video CC0 trong bảng `VIDEO`, `CUT` của `tools/anh/bai-tap.mjs` |
| Tranh động tác ở mục "Bạn đang gặp cái nào?" trang chủ | `public/assets/bai-tap/ve/<đau>-1.webp, -2.webp` (hai nhịp, CSS đổi qua lại) | gốc 1536×1024 ở `brand/dong-tac-ve/`; vẽ bằng AI, một nhân vật áo xanh đậm, nền xanh đêm. Vẽ thêm thì đưa ảnh cũ làm mẫu, hai nhịp phải cùng khung, cùng cỡ người |
| Banner mạng xã hội | `brand/banner/` | chữ ở mảng `BANNERS` trong `tools/banner/tao-banner.mjs`; `npm run banner`. Ảnh `public/assets/banner/web-*.webp` là bản cũ, web không dùng |
| Ảnh chia sẻ `og.jpg`, `og-co-the.jpg` | `public/assets/` | `CHROME=<đường dẫn Chrome> node tools/anh/og.mjs`; chữ trên ảnh nằm trong file này. `og-co-the.jpg` lấy ảnh đội hình, đổi nhân vật thì chạy `tools/3d/doi-hinh.mjs` trước |
| Nhân vật công cụ cơ thể (tranh AI, 20 dáng × 6 góc) | `public/assets/nguoi/`, tranh gốc `tools/3d/ve/tranh/` | `tools/3d/ve/README.md` |
| Ảnh đội hình trang `/cong-cu/` | `public/assets/nguoi/doi-hinh*.webp` | `node tools/3d/doi-hinh.mjs` |

## Thêm dáng nhân vật mới
1. Tạo ảnh bằng AI theo nhân vật mẫu `brand/nhan-vat-ai/ref.webp`, lưu `brand/nhan-vat-ai/nv-<tên>.webp`.
2. `npm run nap-anh`. Lệnh này không ghi đè ảnh đã có trong `public/`; muốn nạp lại thì xóa file cũ trước. Nạp lại nhân vật thì chạy thêm `python3 tools/anh/toc-nau.py` để khử viền vàng, lục ở mép tóc. Viền sáng quanh tay, tóc của `chi-tay`, `khoanh-tay`, `hero-ta` gỡ bằng `tools/anh/sach-vien.py`, chỉ chạy một lần trên ảnh vừa nạp.
3. Cần nền trong suốt (macOS 14 trở lên, Python có `pillow`, `numpy`), lưu cả bản gốc đã tách vào `brand/nhan-vat-cat/`:
   ```bash
   clang -fobjc-arc -framework Foundation -framework Vision -framework CoreImage -framework CoreVideo -framework CoreGraphics tools/nhan-vat/cat-nen.m -o /tmp/catnen
   /tmp/catnen brand/nhan-vat-ai/nv-<tên>.webp /tmp/<tên>.png
   python3 tools/nhan-vat/khu-vien.py /tmp/<tên>.png brand/nhan-vat-ai/nv-<tên>.webp public/assets/nhan-vat/<tên>.webp
   ```
   `npm run nap-anh` nạp bản **còn nền**: xóa ảnh trong `public/` rồi nạp lại thì phải tách nền lại.
4. Thêm một dòng vào `src/data/nhan-vat.json` (web và ảnh bìa dùng) **và** vào danh sách `pose` trong `.pages.yml` (CMS chép riêng, không tự cập nhật).

Ảnh nhân vật đặt lên nền nào cũng được; cần ô nền xanh thì thêm class `.nv-o`. Ánh đèn trong ảnh cảnh chỉnh bằng `tools/anh/doi-neon.py` (giữ cây và đồ ăn đúng màu).

## Ảnh bìa bài blog
- Mặc định: để trống `cover`. Web tự ghép nhân vật + tiêu đề + logo. Chọn dáng bằng `pose`.
- Có ảnh nền riêng: đặt ảnh chụp không chữ ở `public/assets/blog/<slug>/nen.webp`.
- Ảnh minh họa riêng từng bài để in lên bìa: `brand/thumb/<slug>.webp` (gốc PNG đặt ở `brand/thumb-goc/`, `npm run nap-anh` tự chuyển).
- Có file bìa in sẵn chữ (hiện khi chia sẻ Facebook, Zalo): thêm mục `cover` vào spec, `npm run anh`, rồi điền `cover: /assets/blog/<slug>/cover.webp`.

## Đổi màu nền
Sửa các biến nền trong `src/styles/tokens.css`. `#060A1E` còn viết cứng ở `src/layouts/Base.astro` (theme-color), `tools/khoa-web.mjs` và nền ảnh chia sẻ trong `tools/anh/og.mjs`: `grep -rniE "060A1E|101A58|24389E" src tools`.

## Đổi màu nhấn
Sửa `--accent` ở `src/styles/tokens.css` và `ACCENT_HUE` ở `tools/anh/doi-mau.mjs`, rồi `node tools/anh/doi-mau.mjs --tat-ca <hue_cũ>` để đổi màu trong ảnh, và `node tools/anh/tao-anh.mjs --force` để in lại ảnh có chữ (màu lấy từ `tokens.css`). `<hue_cũ>` là giá trị `ACCENT_HUE` trước khi sửa, đang là 222.

`--tat-ca` ghi đè mọi ảnh trong `public/` và `brand/`: commit sạch trước khi chạy, chỉ chạy một lần. Màu còn viết cứng ở `tools/banner/tao-banner.mjs`, `tools/khoa-web.mjs`, `public/assets/sao.svg` và đèn, bục trong `tools/3d/ve/ghep.py`.

Open Peeps (`tools/nhan-vat/peep.cjs`) chỉ còn dùng cho ảnh in từ spec. Đừng dùng nó làm nhân vật trên trang.
