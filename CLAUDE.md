# Ghi chú cho AI agent khi làm việc với repo này

Đọc `README.md` trước: bảng mục lục (mục trên web → file code → dữ liệu), lệnh chạy, việc tiếp theo.

## Bối cảnh
- Web PT "Nghĩa PT": Lê Trọng Nghĩa, hơn 10 năm lập trình viên AI, ngồi văn phòng 8 tiếng/ngày, giờ làm PT. Kèm 1-1 tại TP.HCM và coaching online. Zalo/ĐT 0907754718.
- Người đọc: dân văn phòng Việt Nam. Toàn bộ tiếng Việt, xưng "mình – bạn".
- Giọng: **dứt khoát, mạnh mẽ**, nói thẳng kết luận, câu ngắn. Không giọng giáo viên dỗ dành.
- Tinh thần: **đồng hành, không áp lực**. Nói chuyện bằng kết quả (số đo, mức tạ, giấc ngủ), không ép KPI, không dọa, không chê.
- Astro 7, web tĩnh, deploy GitHub Pages qua `npm run deploy` (nhánh gh-pages). Không có backend; form và thống kê qua Google Apps Script.

## Quy tắc
- Thông tin chung chỉ sửa ở `src/config.mjs`. Nội dung dạng danh sách ở `src/data/`. Bài viết ở `src/content/blog/*.md`, sửa được bằng Pages CMS (`.pages.yml`): giữ đúng tên trường.
- Đường dẫn trong trang viết tuyệt đối (`/blog/`, `/assets/...`); plugin trong `astro.config.mjs` tự gắn base khi build.
- Style section trang chủ ở `src/styles/home/<Tên>.css`, import trong component cùng tên. Mọi breakpoint ở `responsive.css` (riêng trang công cụ/blog có media query cuối file của nó). Màu, font ở `tokens.css`.
- JS chia module trong `src/scripts/`, mỗi module tự thoát nếu trang không có phần tử của nó.
- **Không bịa** kết quả, ảnh trước/sau, đánh giá, chứng chỉ, số liệu cá nhân của Nghĩa. Dữ liệu thật mới vào `ket-qua.json`. Phần minh họa phải ghi "Minh họa".
- Số liệu sức khỏe, dinh dưỡng phải có nguồn đã kiểm (tên + năm + link mở được). Không hứa kết quả. Bài sức khỏe ghi rõ khi nào cần đi khám.
- Bài blog mới: **bắt buộc theo chuẩn SEO trong `docs/viet-blog.md`** (từ khóa, slug, title, description, cấu trúc h2/h3, FAQ, link nội bộ, nguồn) và mẫu `docs/mau-bai-viet.md`. Chạy `npm run kiem-tra` và `npm run build && npm run seo`. Ảnh bìa: chọn `pose` (thư viện `src/data/nhan-vat.json`) hoặc ảnh riêng `brand/thumb/<slug>.webp`. Mục tiêu điểm ≥ 9/10, ghi điểm vào `docs/cham-diem/`.
- Nhân vật: chỉ dùng Open Peeps qua `tools/nhan-vat/peep.cjs` (đeo kính, dáng thon `buff 0.88`, giữ đồng bộ). Không vẽ tay SVG nhân vật.
- Hiệu ứng tôn trọng `prefers-reduced-motion`. Focus rõ, vùng chạm ≥ 44px trên mobile.

## Kiểm tra trước khi push
- `npm run build` không lỗi, `npm run kiem-tra` và `npm run seo` đạt hết.
- Chụp màn hình 1440px và 390px (Playwright): không tràn ngang, không lỗi console.
