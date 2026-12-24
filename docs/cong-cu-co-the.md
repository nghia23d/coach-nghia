# Công cụ Phân tích cơ thể (`/cong-cu/co-the/`)

Hiện nhân vật đúng dáng theo số đo (tranh phẳng, sáu góc), tính % mỡ, BMI, FFMI, TDEE, macro và dáng mục tiêu. Các trang `/cong-cu/tdee/`, `/cong-cu/bmi/`, `/cong-cu/mo-co-the/` dùng chung công cụ này, chỉ khác tiêu đề cho SEO; viết bài mới thì link trang nào cũng được.

| Muốn sửa | File |
|---|---|
| Form, thanh kéo, sân khấu, thanh thời gian | `src/components/BodyTool.astro` + `src/styles/co-the.css` |
| Hỏi đáp dưới công cụ | `src/components/BodyFaq.astro` |
| Dáng mẫu (Gầy, Skinny fat, V-shape, Đô con…) | bảng `MAU` ở `src/scripts/body-figure.js`: BMI, % mỡ, tỉ lệ chỉnh thêm từng vòng. Mỗi dáng có bộ tranh riêng, đổi dáng thì làm lại tranh (`tools/3d/ve/README.md`) |
| Công thức % mỡ | `navyBf()` (có thước dây), `estBf()` (chỉ có cân nặng, chiều cao) ở `src/scripts/body-figure.js`; bảng `VONG` khớp theo đúng `estBf` nên không đổi riêng một trong hai |
| Công thức vòng đo ước tính | bảng `VONG` ở `src/scripts/body-figure.js` (tự kiểm tra: `node src/scripts/body-figure.js`) |
| Dáng mục tiêu, số tuần | `goalBody()`, `plan()` cùng file |
| Mặt, da, tóc, đồ, ánh sáng, bục | tranh ở `public/assets/nguoi/`, cách làm lại: `tools/3d/ve/README.md` |
| Xoay, phóng gần, chỉ số quanh người, thước dây, quầng xanh dáng cũ | `src/scripts/body-2d.js` |
| Chạm vào thanh là núm chạy tới (iPhone không tự làm), dùng cho mọi thanh kéo trong web | `src/scripts/truot.js` |
| Người xem có số đo lạ thì hình co giãn ra sao | `doi()` trong `src/scripts/body-2d.js`; bảng số tính sẵn bằng `tools/3d/ve/xuat.mjs` |
| Người nhiều cơ trông nhỏ hơn hay to hơn dáng mẫu ở gần | `net()` trong `src/scripts/body-2d.js`: vòng chỉ ước tính thì hình mượn tỉ lệ chỉnh thêm của các dáng mẫu ở gần, vòng đã đo thì giữ đúng số. Chữ số không đi qua đây |
| Kết quả chữ và bảng ở dưới | `src/scripts/tools.js`, công thức ở `calc.js`: `energy()` cho công cụ này, `targets()` cho trang tạo giáo án, đổi công thức chung thì sửa cả hai |
| Mức vận động | hai chỗ phải khớp: `ACT` trong `src/scripts/tools.js` và `<select name="act">` trong `BodyTool.astro` |
| Tư thế, tay chân, lưới tóc, đường may | dựng lại gói, xem `tools/3d/README.md` |
| Trang danh sách `/cong-cu/` | `src/pages/cong-cu/index.astro`, `src/components/ToolCard.astro`, `src/styles/cong-cu.css` |

## Hình chạy thế nào
1. `body-tool.js` đọc form, gọi `plan()` ra hai bộ số: hôm nay `M` và mục tiêu `G`.
2. `body-2d.js` tìm dáng mẫu gần nhất theo khối mỡ, khối nạc (`chon()`; từ 58 tuổi dùng bộ tranh tóc bạc), tải tranh của góc đang xem và bảng số `<mã>.json`.
3. Tranh nằm trên lưới 13 × 29 nút. Bảng số cho biết mỗi nút dời bao nhiêu khi cổ, tay, eo… to thêm 1%, web cộng lại là ra dáng của người xem: mép người lệch trung bình 3–6 mm so với tính đủ bằng lưới 3D. Đầu chỉ phóng đều nên mặt không bao giờ méo, số gõ nhầm (đùi 100, mông 60) bị chặn bớt.
4. Kéo thanh "Hôm nay → Mục tiêu" là đổi số đo dần, qua dáng mẫu khác thì chuyển mờ sang tranh mới. Quầng xanh là dáng hôm nay nằm phía sau. Hình chỉ vẽ lại khi có gì đổi, đứng yên thì không tốn máy.
5. Lần đầu mở tải khoảng 0,7 MB, các góc và dáng khác tải khi cần. Máy không có WebGL2 thì hiện tranh dáng gần nhất, không kéo giãn; tắt JavaScript hay chưa tải xong thì hiện hình nét (`bodySVG`), số liệu y như nhau.

## Số đo lấy từ đâu
- Có thước dây thì dùng đúng số nhập. Chưa có thì ước tính bằng bảng `VONG`, hiện dấu `~`.
- Eo, mông, bắp tay: khớp trên người 18–80 tuổi của NHANES (CDC Mỹ, 1999–2020; eo 20.117 nam, 20.042 nữ; mông 3.848 nam, 3.954 nữ), tải ở https://wwwn.cdc.gov/Nchs/Data/Nhanes/. Ngực, cổ, vai, đùi, bắp chân, cẳng tay: 4.080 nam, 1.982 nữ của ANSUR II (quân đội Mỹ, 2012, 17–58 tuổi), https://www.openlab.psu.edu/ansur2/, đùi và bắp chân ghép thêm mức giảm theo tuổi của NHANES.
- Dạng công thức: `vòng = e^(a + b·ln(cao) + c·ln(nặng) + d·lệch mỡ + e·t + f·t² + g·ln²(BMI/25))`, `t = (tuổi − 30)/10`, `lệch mỡ = % mỡ đang dùng − estBf`. Không nhập % mỡ thì lệch mỡ bằng 0.
- Eo nhân 0,98: các khảo sát người Việt đã công bố (STEPS 2009, https://pmc.ncbi.nlm.nih.gov/articles/PMC10400857/; STEPS 2015, https://doi.org/10.1371/journal.pone.0198202; TP.HCM, https://pmc.ncbi.nlm.nih.gov/articles/PMC7718968/) có eo nhỏ hơn công thức trung bình 2,6%.
- Kiểm trên đợt đo 2021–2023 không dùng để khớp: lệch trung bình cả nhóm dưới 1 cm ở mọi nhóm tuổi. Từng người: eo lệch cỡ 5 cm, mông 4–5, ngực 3–4, đùi 2–3, bắp tay, bắp chân 2, cổ 1,5.
- Nam tập lâu năm (ít mỡ hơn mức thường gặp ở cùng cân nặng từ 6 điểm trở lên) được cộng thêm phần `NAC`: tay, ngực, mông, đùi to dần, eo nhỏ dần, đủ mức khi ít hơn 15 điểm. Lấy từ hai nhóm nam thi đấu thể hình: 29 người (170,3 cm, 74,6 kg, 6,4% mỡ, bắp tay thả lỏng 35,55, ngực 102,0; Gaines, Virginia Tech 2001, https://vtechworks.lib.vt.edu/server/api/core/bitstreams/a4958955-1cfe-462e-adce-a11e6a40eebe/content) và 24 người (173 cm, 80 kg, 6,6% mỡ, ngực 111, eo 78,5, mông 100,6, đùi 64,2, bắp chân 40,6; de Moraes 2019, https://www.jssm.org/jssm-18-772.xml-Fulltext). Nhóm sau có bắp tay 42,2 nhưng bài không ghi đo lúc gồng hay thả lỏng nên không dùng.
- Chỗ yếu: ngực, cổ, vai của người trên 58 tuổi là suy ra, không có số đo; nữ tập lâu năm chưa có nguồn đo tin được nên vẫn dùng mức trung bình.
- `estBf`: khớp trên 28.876 người đo máy quét DXA (NHANES 1999–2018), trừ 2,3 điểm (nam), 3,3 điểm (nữ) cho cùng mức với máy đo điện trở ở phòng tập.
- Bắp tay, cẳng tay là số đo lúc thả lỏng.

## Kiểm tra sau khi sửa
`npm run kiem-tra` dựng 182 dáng nam nữ từ rất gầy tới béo phì, 30 và 75 tuổi, báo lỗi khi vòng nào lệch số quá 0,5 cm, quấn thước quanh lớp đang hiện (cả quần áo) lệch quá 2 cm, hoặc thể tích lệch xa cân nặng. Rồi mở trang ở 1440px và 390px, bấm hết dáng mẫu, bấm từng chỉ số để thước dây quấn vào.
