# Chấm điểm nhóm ai-tap-luyen (10 bài)

Điểm do người biên tập tự chấm theo thang trong `docs/viet-blog.md`. Số liệu đã đối chiếu với PubMed, Europe PMC, trang tạp chí.

| Bài | Điểm trước | Điểm sau | Đã sửa gì (≤ 15 từ) |
|---|---|---|---|
| prompt-chatgpt-lap-lich-tap-gym | 7,8 | 9,2 | Sửa số liệu ACSM/Zaleski, thêm cảnh báo vào prompt, giọng dứt khoát |
| app-ai-dem-calo-chup-anh-co-chinh-xac | 6,3 | 9,1 | Thay số sai (15/16 thành 11/16), bỏ số bịa, thêm prompt |
| app-ai-kiem-tra-tu-the-tap-gioi-han | 7,0 | 9,1 | Sửa mô tả Baldinger (lunge, 16 người) và Wade 2023 |
| chatgpt-vs-pt-khac-nhau-o-dau | 7,9 | 9,2 | Nêu rõ phiên bản, đúng tên tổng quan JMIR 2026, bỏ "2 lần/nhóm cơ" |
| coi-co-the-nhu-he-thong-nguoi-lam-code-tap-gym | 7,3 | 9,0 | Đổi tiêu đề, trích ACSM/Shcherbina đúng, mở bài dứt khoát |
| dong-ho-thong-minh-chi-so-nao-dang-quan-tam | 7,0 | 9,1 | Xác minh ngưỡng bước Paluch, sửa Chinoy (độ đặc hiệu thấp) |
| du-lieu-suc-khoe-trong-app-ai-quyen-rieng-tu | 6,2 | 9,0 | Cập nhật Luật 91/2025 và NĐ 356/2025, sửa trích NĐ 13, FTC |
| ai-tu-van-dinh-duong-bo-sung-sai-cho-nao | 7,5 | 9,1 | Sửa mô tả PLOS ONE, Schoenfeld, thêm số 72,7% và 10% trích dẫn |
| prompt-chatgpt-thuc-don-mon-viet | 7,6 | 9,1 | Thay số O'Hara sai, thêm cảnh báo vào prompt, giọng dứt khoát |
| theo-doi-tien-do-tap-bang-bang-tinh-va-ai | 7,2 | 9,0 | Thêm ví dụ bảng 3 tuần, xử lý ô trống, dùng Lichtman đúng |

## Số liệu đã sửa hoặc bỏ

- **O'Hara 2025 (Nutrients, 114 ảnh, ChatGPT-4):** sửa "ước lượng thấp 15/16 chất" thành 11/16 chất (13/16 chênh hơn 10%); precision 93,0% đúng. Bỏ "recall 84,6%", "thấp ở 87/114 bữa (76%)" vì không có trong bài. Thêm: khối lượng chỉ khớp ở khẩu phần nhỏ. Có đủ tác giả, DOI 10.3390/nu17040607.
- **Nghiên cứu "ChatGPT-5":** tìm ra là Rodríguez-Jiménez và cộng sự, Nutrients 2025 (195 món, 4 mức thông tin, DOI 10.3390/nu17223613). Bỏ ý "calo/carb ổn hơn, đạm/béo kém hơn" vì không xác minh được.
- **Lichtman 1992 NEJM:** 47% là của 10 người béo phì "kháng ăn kiêng" (khai ăn thấp hơn 47%, khai vận động cao hơn 51%), không phải người nói chung. Đã ghi rõ mẫu nhỏ. Sửa tên bài cho đủ (".. in obese subjects").
- **ACSM 2009 (PMID 19204579):** xác nhận. Bỏ ý "mỗi nhóm cơ 2 lần/tuần" gán cho ACSM. Thay bằng: người mới 2 đến 3 ngày/tuần, tăng tải 2 đến 10% khi làm thêm 1 đến 2 lần.
- **Paluch 2022:** xác nhận ngưỡng 6.000 đến 8.000 (từ 60 tuổi) và 8.000 đến 10.000 (dưới 60); thêm 47.471 người. Bỏ câu "theo mình nhớ".
- **Shcherbina 2017:** xác nhận 27,4% đến 92,6% calo; Apple 2,0% và Samsung 6,8% là tính chung mọi hoạt động, không chỉ đạp xe.
- **Chinoy 2021:** độ đặc hiệu thấp (0,18 đến 0,54), mẫu 34 người. Sửa "nhận biết thức tốt".
- **Zaleski 2024:** 91% chính xác, 41% đầy đủ xác nhận. Chạy với ChatGPT bản tháng 2/2023, chuẩn ACSM GETP. Bỏ ý "phần thiếu là cá nhân hóa".
- **JMIR 2026 (e107244):** là tổng quan về tập trị liệu (11 nghiên cứu), ghi rõ thay vì gọi chung. Có đủ tác giả.
- **Schoenfeld 2013:** xác nhận (23 nghiên cứu về phì đại; tổng lượng đạm là yếu tố mạnh nhất).
- **Baldinger 2025:** 16 người, bài lunge (không phải squat); 23,8 độ so với 14,1 đến 14,9 độ xác nhận. Bỏ tuyên bố "mặt phẳng trước kém kiểm chứng".
- **PMC10635560:** là Wade 2023 (PLOS ONE), đi bộ, 15 người; khớp bị che sai gấp đôi; cổ chân ±12 độ.
- **PLOS ONE 2025 (PMC12685196):** ChatGPT-4 đạt 82/88, nhỉnh hơn sinh viên dinh dưỡng, nên đã bỏ câu "mô hình còn thiếu sắc thái so với sinh viên".
- **JMIR AI 2025 (Copilot):** 31,7 đến 36,1% chính xác, 48,5% có khuyên hỏi chuyên gia, xác nhận. Thêm: 72,7% trích dẫn từ nguồn chưa kiểm chứng, 10% câu trích dẫn sai nội dung. Ghi rõ là một công cụ, tiếng Nhật.
- **Nghị định 13/2023:** điểm b khoản 4 Điều 2 là "tình trạng sức khỏe và đời tư được ghi trong hồ sơ bệnh án". Nghị định này đã bị NĐ 356/2025/NĐ-CP thay thế từ 01/01/2026. Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 (thông qua 26/06/2025) hiệu lực 01/01/2026. Đã cập nhật.
- **FTC HBNR:** sửa thành "bản cuối năm 2024 (Federal Register 30/05/2024)".
- **Calo món Việt (cơm tấm, phở, bún bò, cơm gà, chén cơm):** giữ, đã gắn nhãn ước lượng theo khoảng.
- **Đổi tiêu đề:** coi-co-the... (thiếu từ khóa tìm kiếm), dong-ho..., ai-tu-van... (giảm độ dài, rõ chủ đề).
- Cập nhật spec và tạo lại ảnh bảng cho 4 bài (calo ảnh, tư thế, đồng hồ, dữ liệu sức khỏe).

## Còn chưa chắc

- Điểm là tự chấm, chưa có người đọc độc lập.
- NĐ 356/2025: danh mục dữ liệu nhạy cảm mới và việc thay thế NĐ 13 dựa trên nguồn thứ cấp (PwC, LuatVietnam); chưa đọc toàn văn vì thuvienphapluat.vn chặn truy cập.
- Link FTC và thuvienphapluat chặn công cụ tự động (403/404 khi curl); đã xác minh nội dung qua cách khác, nên nên mở thử bằng trình duyệt.
- Ngày FTC "tháng 4/2024" đã bỏ, chỉ giữ ngày đăng Federal Register 30/05/2024 do trang FTC xác nhận.
