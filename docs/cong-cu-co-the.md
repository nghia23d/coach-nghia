# Công cụ Phân tích cơ thể (`/cong-cu/co-the/`)

Vẽ dáng người theo số đo, tính % mỡ, BMI, FFMI, TDEE, macro và dáng mục tiêu. Các trang `/cong-cu/tdee/`, `/cong-cu/bmi/`, `/cong-cu/mo-co-the/` dùng chung công cụ này, chỉ khác tiêu đề cho SEO; viết bài mới thì link trang nào cũng được.

| Phần | File |
|---|---|
| Khung trang, ô nhập, hỏi đáp | `src/components/BodyTool.astro`, `BodyFields.astro`, `BodyFaq.astro` |
| Công thức | `src/scripts/calc.js`: `energy()` cho công cụ này, `targets()` cho trang tạo giáo án, hệ số khác nhau nên sửa cả hai nếu đổi công thức chung |
| Mức vận động | hai chỗ phải khớp: `ACT` trong `src/scripts/tools.js` và thẻ `<select name="act">` trong `BodyTool.astro` |
| Phân tích, hiện kết quả | `src/scripts/tools.js` |
| Hình 2D, số đo, mục tiêu | `src/scripts/body-figure.js` (tự kiểm tra: `node src/scripts/body-figure.js`) |
| Thanh kéo, đổi 2D/3D | `src/scripts/body-tool.js` |
| Người 3D (three.js) | `src/scripts/body-3d.js`; chỉ tải khi máy có WebGL2, không thì giữ hình 2D |

## Tạo lại mô hình 3D
1. `node tools/3d/build.mjs`: dựng từ MakeHuman (CC0) ra `public/assets/3d/`. Lần đầu tải khoảng 280 MB vào `tools/3d/.cache` (không lên git).
2. Chạy web ở cổng 4329, rồi `CHROME=<đường dẫn Chrome> node tools/3d/snap.cjs` chụp ảnh cho thẻ.
3. `node tools/anh/og-co-the.mjs` tạo ảnh chia sẻ.

## Hình 3D già theo tuổi
- Dáng: target `tuoi-male`, `tuoi-female` (old − young của MakeHuman; thân giảm một nửa, nam giảm thêm ở cằm, má, quanh miệng).
- Da: ba lớp trẻ → trung niên (`da-*-trung`) → lớn tuổi (`da-*-gia`, đã cân màu). Nét mặt theo tuổi và tóc bạc từ thái dương vẽ trong shader.
- Đường cong theo tuổi nằm trong `set()` của `src/scripts/body-3d.js`.
