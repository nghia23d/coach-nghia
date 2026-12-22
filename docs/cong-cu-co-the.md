# Công cụ Phân tích cơ thể (`/cong-cu/co-the/`)

Vẽ dáng người 3D theo số đo, tính % mỡ, BMI, FFMI, TDEE, macro và dáng mục tiêu. Các trang `/cong-cu/tdee/`, `/cong-cu/bmi/`, `/cong-cu/mo-co-the/` dùng chung công cụ này, chỉ khác tiêu đề cho SEO; viết bài mới thì link trang nào cũng được.

| Muốn sửa | File |
|---|---|
| Form, thanh kéo, sân khấu, thanh thời gian | `src/components/BodyTool.astro` + `src/styles/co-the.css` |
| Hỏi đáp dưới công cụ | `src/components/BodyFaq.astro` |
| Dáng mẫu (Gầy, Skinny fat, V-shape, Đô con…) | bảng `MAU` ở `src/scripts/body-tool.js`: BMI, % mỡ, tỉ lệ chỉnh thêm từng vòng |
| Công thức % mỡ | `navyBf()` (có thước dây), `estBf()` (chỉ có cân nặng, chiều cao) ở `src/scripts/body-figure.js`; sửa `navyBf` thì sửa cả phép suy ngược vòng eo và bài tự kiểm tra trong cùng file |
| Công thức vòng đo ước tính | bảng `VONG` ở `src/scripts/body-figure.js` (tự kiểm tra: `node src/scripts/body-figure.js`) |
| Dáng mục tiêu, số tuần | `goalBody()`, `plan()` cùng file |
| Ánh sáng, tư thế, chỉ số quanh người, thước dây | `src/scripts/body-3d.js` (three.js) |
| Kết quả chữ và bảng ở dưới | `src/scripts/tools.js`, công thức ở `calc.js`: `energy()` cho công cụ này, `targets()` cho trang tạo giáo án, đổi công thức chung thì sửa cả hai |
| Mức vận động | hai chỗ phải khớp: `ACT` trong `src/scripts/tools.js` và `<select name="act">` trong `BodyTool.astro` |
| Tóc, đồ mặc, màu da của nhân vật | `tools/3d/README.md` |
| Trang danh sách `/cong-cu/` | `src/pages/cong-cu/index.astro`, `src/components/ToolCard.astro`, `src/styles/cong-cu.css` |

## Hình chạy thế nào
1. `body-tool.js` đọc form, gọi `plan()` ra hai bộ số: hôm nay `M` và mục tiêu `G`.
2. `body-shape.js` nắn lưới người cho từng vòng (cổ, ngực, eo, mông, bắp tay, cẳng tay, đùi, bắp chân, bề ngang vai) bằng đúng số trong `M`, `G`.
3. `body-3d.js` vẽ; kéo thanh "Hôm nay → Mục tiêu" chỉ là pha hai dáng trên GPU nên mượt cả máy yếu.
4. Máy không có WebGL2 hoặc bật tiết kiệm dữ liệu thì giữ hình 2D (`bodySVG`), số liệu y như nhau.

## Số đo lấy từ đâu
- Có thước dây thì dùng đúng số nhập. Chưa có thì ước tính bằng bảng `VONG`, hiện dấu `~`.
- `VONG` là hồi quy trên dữ liệu đo thật của 4.082 nam, 1.986 nữ (ANSUR II, quân đội Mỹ, 2012, công khai): https://www.openlab.psu.edu/ansur2/. Lệch trung bình dưới 0,5 cm ở mọi nhóm gầy tới béo, từng người lệch cỡ 1,5–3 cm. Mẫu là người Mỹ, chưa có bộ số đo công khai tương đương của người Việt.
- Bắp tay, cẳng tay là số đo lúc thả lỏng.
- Eo suy ngược từ công thức Hải quân Mỹ, nên đo đúng số đó sẽ ra lại đúng % mỡ.

## Kiểm tra sau khi sửa
`npm run kiem-tra` dựng 140 dáng nam nữ từ rất gầy tới béo phì, báo lỗi khi vòng nào lệch số quá 0,5 cm hoặc thể tích lệch xa cân nặng. Rồi mở trang ở 1440px và 390px, bấm hết dáng mẫu, bấm từng chỉ số để thước dây quấn vào.
