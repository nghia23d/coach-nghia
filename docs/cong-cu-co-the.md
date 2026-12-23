# Công cụ Phân tích cơ thể (`/cong-cu/co-the/`)

Vẽ dáng người 3D theo số đo, tính % mỡ, BMI, FFMI, TDEE, macro và dáng mục tiêu. Các trang `/cong-cu/tdee/`, `/cong-cu/bmi/`, `/cong-cu/mo-co-the/` dùng chung công cụ này, chỉ khác tiêu đề cho SEO; viết bài mới thì link trang nào cũng được.

| Muốn sửa | File |
|---|---|
| Form, thanh kéo, sân khấu, thanh thời gian | `src/components/BodyTool.astro` + `src/styles/co-the.css` |
| Hỏi đáp dưới công cụ | `src/components/BodyFaq.astro` |
| Dáng mẫu (Gầy, Skinny fat, V-shape, Đô con…) | bảng `MAU` ở `src/scripts/body-figure.js`: BMI, % mỡ, tỉ lệ chỉnh thêm từng vòng. Mỗi dáng có bộ ảnh vẽ riêng, đổi dáng thì vẽ lại (`tools/3d/ve/README.md`) |
| Công thức % mỡ | `navyBf()` (có thước dây), `estBf()` (chỉ có cân nặng, chiều cao) ở `src/scripts/body-figure.js`; bảng `VONG` khớp theo đúng `estBf` nên không đổi riêng một trong hai |
| Công thức vòng đo ước tính | bảng `VONG` ở `src/scripts/body-figure.js` (tự kiểm tra: `node src/scripts/body-figure.js`) |
| Dáng mục tiêu, số tuần | `goalBody()`, `plan()` cùng file |
| Mặt, da, tóc, đồ, ánh sáng trên người | ảnh AI vẽ ở `public/assets/3d/ve/`, cách vẽ lại: `tools/3d/ve/README.md` |
| Xoay, bục, chỉ số quanh người, thước dây, quầng xanh dáng cũ | `src/scripts/body-3d.js` (three.js); máy quay, bốn góc nghỉ: `KHUNG` ở `src/scripts/body-view.js` |
| Dáng người theo số đo | `src/scripts/body-shape.js` |
| Kết quả chữ và bảng ở dưới | `src/scripts/tools.js`, công thức ở `calc.js`: `energy()` cho công cụ này, `targets()` cho trang tạo giáo án, đổi công thức chung thì sửa cả hai |
| Mức vận động | hai chỗ phải khớp: `ACT` trong `src/scripts/tools.js` và `<select name="act">` trong `BodyTool.astro` |
| Tư thế, tay chân, lưới tóc, đường may | dựng lại gói, xem `tools/3d/README.md` |
| Trang danh sách `/cong-cu/` | `src/pages/cong-cu/index.astro`, `src/components/ToolCard.astro`, `src/styles/cong-cu.css` |

## Hình chạy thế nào
1. `body-tool.js` đọc form, gọi `plan()` ra hai bộ số: hôm nay `M` và mục tiêu `G`.
2. `body-shape.js` tìm dáng người. Gói `nguoi-*.bin.gz` chứa một người gốc và 46 hướng đổi dáng (cao, béo, vai rộng, tay to…), phần lớn lấy từ bộ dáng người MHR của Meta; chương trình giải ra bộ hệ số sao cho mọi vòng trên hình bằng đúng số trong `M`, `G`, bề dày ngực, bụng, mông như người thật ở vòng đó (ANSUR II), chỗ không đo thì gần người trung bình nhất. Độ nổi cơ, bụng nhô, mặt đầy, lưng còng và nếp nhăn theo tuổi đặt ở `net()`. Mỗi lần đổi số mất vài phần nghìn giây.
3. `body-3d.js` vẽ: chiếu ảnh AI của vài dáng mẫu gần nhất lên lưới. Đứng yên thì người ở một trong bốn góc đã vẽ (trước, sau, hai bên), hiện đúng y ảnh; đang xoay thì dùng tấm da ghép sẵn. Kéo thanh "Hôm nay → Mục tiêu" chỉ là pha hai dáng trên GPU nên mượt cả máy yếu. Lần đầu mở tải khoảng 1 MB, các góc khác tải khi người dùng chạm vào.
4. Máy không có WebGL2 hoặc bật tiết kiệm dữ liệu thì giữ hình 2D (`bodySVG`), số liệu y như nhau.

## Số đo lấy từ đâu
- Có thước dây thì dùng đúng số nhập. Chưa có thì ước tính bằng bảng `VONG`, hiện dấu `~`.
- Eo, mông, bắp tay: khớp trên người 18–80 tuổi của NHANES (CDC Mỹ, 1999–2020; eo 20.117 nam, 20.042 nữ; mông 3.848 nam, 3.954 nữ), tải ở https://wwwn.cdc.gov/Nchs/Data/Nhanes/. Ngực, cổ, vai, đùi, bắp chân, cẳng tay: 4.080 nam, 1.982 nữ của ANSUR II (quân đội Mỹ, 2012, 17–58 tuổi), https://www.openlab.psu.edu/ansur2/, đùi và bắp chân ghép thêm mức giảm theo tuổi của NHANES.
- Dạng công thức: `vòng = e^(a + b·ln(cao) + c·ln(nặng) + d·lệch mỡ + e·t + f·t² + g·ln²(BMI/25))`, `t = (tuổi − 30)/10`, `lệch mỡ = % mỡ đang dùng − estBf`. Không nhập % mỡ thì lệch mỡ bằng 0.
- Eo nhân 0,98: các khảo sát người Việt đã công bố (STEPS 2009, https://pmc.ncbi.nlm.nih.gov/articles/PMC10400857/; STEPS 2015, https://doi.org/10.1371/journal.pone.0198202; TP.HCM, https://pmc.ncbi.nlm.nih.gov/articles/PMC7718968/) có eo nhỏ hơn công thức trung bình 2,6%.
- Kiểm trên đợt đo 2021–2023 không dùng để khớp: lệch trung bình cả nhóm dưới 1 cm ở mọi nhóm tuổi. Từng người: eo lệch cỡ 5 cm, mông 4–5, ngực 3–4, đùi 2–3, bắp tay, bắp chân 2, cổ 1,5.
- Chỗ yếu: ngực, cổ, vai của người trên 58 tuổi là suy ra, không có số đo; người rất ít mỡ (12% trở xuống) mà nặng thì eo ước tính to hơn thật chừng 2–3 cm.
- `estBf`: khớp trên 28.876 người đo máy quét DXA (NHANES 1999–2018), trừ 2,3 điểm (nam), 3,3 điểm (nữ) cho cùng mức với máy đo điện trở ở phòng tập.
- Bắp tay, cẳng tay là số đo lúc thả lỏng.

## Kiểm tra sau khi sửa
`npm run kiem-tra` dựng 182 dáng nam nữ từ rất gầy tới béo phì, 30 và 75 tuổi, báo lỗi khi vòng nào lệch số quá 0,5 cm, quấn thước quanh lớp đang hiện (cả quần áo) lệch quá 2 cm, hoặc thể tích lệch xa cân nặng. Rồi mở trang ở 1440px và 390px, bấm hết dáng mẫu, bấm từng chỉ số để thước dây quấn vào.
