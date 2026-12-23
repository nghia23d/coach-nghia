# Ghi chú cho AI agent khi làm việc với repo này

Web PT "Nghĩa PT" (Astro 7, tĩnh). `README.md` có mục lục: trang nào → file nào → dữ liệu nào. Đọc file này xong là làm được; cần chi tiết mới mở tài liệu trong `docs/`.

## Ba điều dễ sai nhất
1. Đẩy `main` không làm web đổi. Lên web bằng `npm run deploy` (nhánh gh-pages); CMS vừa sửa thì `git pull` trước. Web đã đổi khi `curl -s https://nghia23d.github.io/coach-nghia/version.json` giống `dist/version.json`.
2. Nhân vật trên web là ảnh AI theo ảnh thật (`public/assets/nhan-vat/`). Không vẽ SVG tay, không thay bằng Open Peeps.
3. Không bao giờ commit `.mat-khau`, `.mat-khau.tat`: repo public.

## Việc hay làm → sửa ở đâu

| Việc | Sửa |
|---|---|
| SĐT, Zalo, mạng xã hội, menu | `src/config.mjs`; SĐT còn viết cứng ở `integrations/google-sheets/Code.gs` (`ZALO`, sửa xong phải triển khai lại Apps Script) và `tools/banner/tao-banner.mjs` (dạng `0907 754 718`) |
| Giá | `src/data/bang-gia.json` + câu hỏi về giá trong `src/data/hoi-dap.json`. Buổi nào rẻ hơn `sanBuoi` thì build báo lỗi; `nhan` của gói online ("Tiết kiệm 1 triệu") là chữ viết tay, đổi giá thì sửa theo |
| Chữ trang chủ | `src/data/trang-chu.json`; đầu trang ở `src/components/home/Hero.astro` |
| Thêm, bỏ, đổi thứ tự mục trang chủ | `src/pages/index.astro` + `src/components/home/<Tên>.astro` + `src/styles/home/<Tên>.css` |
| Bài blog mới | `src/content/blog/<slug>.md` theo `docs/viet-blog.md` |
| Học viên thật, chứng chỉ | `src/data/ket-qua.json` (lộ trình mẫu là `story.json`) |
| Bài tập trong giáo án | `src/data/giao-an.js` (`EX`, `FIX`, độ khó `KHO`) + `src/data/bai-tap.json`, rồi `npm run bai-tap` |
| Màu, font | `src/styles/tokens.css`, `fonts.css`; đọc `docs/thiet-ke.md` trước |
| Công cụ cơ thể, nhân vật (tranh phẳng, không phải 3D) | `docs/cong-cu-co-the.md`; thêm công cụ mới: README, mục "Thêm một công cụ mới" |
| Menu điện thoại | `src/components/Header.astro`, `src/scripts/nav.js`, `src/styles/layout.css` |
| Ảnh | `docs/anh.md` |

## Nội dung
- Nghĩa: hơn 10 năm lập trình viên AI, từng ngồi văn phòng 8 tiếng/ngày, giờ làm PT. Kèm 1-1 tại Phú Nhuận và quận lân cận, coaching online.
- Người đọc: dân văn phòng Việt Nam. Xưng "mình – bạn". Giọng **dứt khoát**, nói thẳng kết luận, câu ngắn. Đồng hành, không áp lực: nói bằng số đo, không dọa, không chê, không ép.
- Ít chữ. Chủ web hay chê chữ nhiều và chú thích thừa.
- **Không bịa** kết quả, ảnh trước/sau, đánh giá, chứng chỉ, số liệu của Nghĩa. Phần minh họa phải ghi rõ là minh họa.
- Số liệu sức khỏe, dinh dưỡng phải có nguồn mở được (tên + năm + link). Không hứa kết quả. Bài sức khỏe ghi khi nào cần đi khám.

## Code
- Nội dung dạng danh sách ở `src/data/`; file có trong `.pages.yml` thì giữ đúng tên trường, CMS đang dùng.
- Đường dẫn viết tuyệt đối (`/blog/`, `/assets/...`); plugin trong `astro.config.mjs` tự gắn đường dẫn gốc khi build.
- Breakpoint chung ở `responsive.css`; CSS của công cụ, blog và vài mục có media query riêng cuối file.
- Hiệu ứng tôn trọng `prefers-reduced-motion`, mỗi trang tối đa một chuyển động tự chạy. Focus rõ, vùng chạm ≥ 44px trên điện thoại.

## Kiểm tra trước khi deploy
- `npm run build && npm run kiem-tra && npm run seo`: không lỗi.
- Chụp 1440px và 390px (Playwright): không tràn ngang, không lỗi console.
- Đổi giao diện lớn: tự soát rồi đưa người chấm độc lập theo `docs/cham-diem/web.md`.
