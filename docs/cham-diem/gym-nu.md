# Chấm điểm danh mục Gym cho nữ (kiểm lần 2, biên tập độc lập)

Thang 10 theo `docs/viet-blog.md`. "Điểm tự chấm" là điểm lần trước, "Điểm sau kiểm" là điểm sau khi kiểm chứng nguồn và sửa bài.

| Bài | Điểm tự chấm | Điểm sau kiểm | Đã sửa gì (≤15 từ) |
|---|---|---|---|
| pcos-tap-luyen-nhu-the-nao | 9.2 | 9.3 | Đối chiếu bản gốc Teede 2023: 150–300/250 phút, tập cơ 2 ngày |
| tap-gym-sau-sinh-khi-nao-bat-dau | 9.3 | 9.1 | Làm mềm ACOG và Goom 2019, sửa lời NHS và NHS Lanarkshire |
| den-ky-kinh-nguyet-co-nen-tap-gym | 9.3 | 9.3 | Bỏ số 1–2 kg và mốc đau 1–3 ngày không nguồn |
| lan-dau-di-gym-nu-chuan-bi-gi | 9.1 | 9.2 | Gắn nhãn 5 câu là bản rút gọn, link PAR-Q+ chính thức |
| nu-can-an-bao-nhieu-dam-moi-ngay | 9.2 | 9.3 | Sửa Morton (chỉ nhóm bổ sung đạm), ISSN 20–40 g, thêm nguồn RDA |
| giam-mo-bung-duoi-cho-nu | 9.3 | 9.3 | Sửa mô tả Ramirez-Campillo (13 nghiên cứu, tập chi), bớt 1 link |
| giam-mo-dui-cho-nu | 9.2 | 9.3 | Ghi rõ bằng chứng là tập chi, thêm cấp cứu khi đau ngực |
| cellulite-co-mat-khong-tap-gym | 9.1 | 9.2 | Bỏ lời hứa "nhạt đi", gắn nhãn quan sát, bỏ "người mẫu" |
| cardio-hay-ta-cho-nu-giam-can | 9.3 | 9.2 | Bỏ "tuân thủ nghiêm" không nguồn, làm mềm chuyện mất cơ |
| tap-mong-to-tron-hip-thrust-bai-nao-hieu-qua | 9.5 | 9.3 | Sửa PMID Schoenfeld 2017 sai (28834797 thành 27433992) |
| tap-tai-nha-voi-day-khang-luc-cho-nu | 9.3 | 9.3 | Lopes là 8 nghiên cứu, không phải thử nghiệm ngẫu nhiên; ghi mốc đạm |
| tap-tay-cho-nu-khong-bi-to | 9.3 | 9.3 | Sửa tóm nhanh 6–10 hiệp thành 4–6, bớt 1 link |

`node tools/kiem-tra.mjs` cho cả 12 bài: đạt. SEO: title 47–59 ký tự, description 145–159 ký tự, không h1, 3–4 câu hỏi thường gặp, 2–4 link bài, 1 link công cụ.

## Số liệu đã kiểm trực tiếp với nguồn gốc

- Teede 2023 (PMC10505534, mục 3.4): 150–300 phút vừa hoặc 75–150 phút mạnh, cộng tập cơ 2 ngày không liên tiếp; tối thiểu 250 phút vừa hoặc 150 phút mạnh để giảm cân khiêm tốn và ngừa tăng lại cân; không có bằng chứng kiểu ăn hay kiểu tập nào hơn kiểu nào; chu kỳ trên 35 ngày là bất thường (từ 3 năm sau dậy thì).
- McNulty 2020 (51 nghiên cứu, ảnh hưởng nhỏ, chất lượng chứng cứ thấp), Cochrane Armour 2019 (12 nghiên cứu, 854 người, khoảng 25 mm trên thang 100 mm, 45–60 phút, từ 3 buổi mỗi tuần, chưa có nghiên cứu tập tạ).
- Morton 2018 (49 nghiên cứu, 1.863 người, mốc 1,62 g/kg), ISSN 2017 (1,4–2,0 g/kg; 2,3–3,1 khi thiếu năng lượng; 20–40 g mỗi lần), Vispute 2011, Willis 2012 (STRRIDE), Roberts 2020, Refalo 2025, Lopes 2019 (8 nghiên cứu), Luebberding 2015 (67 bài, 19 có đối chứng ngẫu nhiên), Contreras 2015 (69,5% so với 29,4%), Plotkin 2023, Schoenfeld 2017 (15 nghiên cứu), Ramirez-Campillo 2022 (13 nghiên cứu, 37 so sánh, 17 và 20).
- NHS: bài sàn chậu (giữ không quá 10 giây, 10 lần, ít nhất 3 lần mỗi ngày), khe cơ bụng khoảng 2 ngón, về bình thường quanh 8 tuần, tránh sit-up và plank lúc đầu. NHS Lanarkshire: tập năm đầu sau sinh không ảnh hưởng xấu đến sữa. PAR-Q+ 2023 (Warburton, HFJC) có thật, bản chính thức ở eparmedx.com.

## Số liệu đã sửa hoặc bỏ

- PCOS: bỏ lối trích Moran 2020/hướng dẫn 2018 và câu "chưa đối chiếu được 250 phút"; thay bằng số của bản 2023. Bỏ link PMID 37580861 (không xác minh được), giữ bản mở PMC. Câu về inositol, kiểu ăn, "chứng cứ vận động mức thấp" viết lại đúng lời hướng dẫn.
- Sau sinh: bỏ "ACOG cho rằng nếu không biến chứng thì an toàn" (chưa đọc được bản gốc ACOG 804, chỉ giữ ý đã xác nhận: có lợi, giúp phòng trầm cảm, cần cá nhân hóa, không nêu số ngày). Mốc 3 tháng chạy bộ của Goom 2019 viết là "mốc sớm nhất, sau đánh giá, khuyến nghị chuyên gia"; bỏ câu "nhóm tác giả nói bằng chứng hạn chế".
- Kinh nguyệt: bỏ "cân dao động 1–2 kg do giữ nước" và "đau bụng kinh giảm sau 1–3 ngày" (không nguồn).
- Dinh dưỡng: Morton chỉ áp dụng cho thử nghiệm có bổ sung đạm; mọi chỗ "mốc nhiều nghiên cứu dùng" đổi thành "mốc tham khảo, ISSN 1,4–2,0". RDA 0,8 g/kg ghi là của Viện Y học Hoa Kỳ 2005 kèm link.
- Cellulite: bỏ câu "đa số nhạt đi được", bỏ ý "da căng hơn trên nền cơ" như sự thật, bỏ "người mẫu"; ghi con số 80–90% là ước lượng.
- Giảm mỡ cục bộ: Ramirez-Campillo là so sánh chi tập với chi không tập, nên đã ghi rõ giới hạn khi suy ra cho bụng, đùi, tay.
- Sai PMID: Schoenfeld 2017 dose-response (trước đó trỏ nhầm sang bài low-load vs high-load). Lopes 2019 không phải "thử nghiệm ngẫu nhiên".

## Chưa kiểm được

- Văn bản đầy đủ ACOG 804 và Goom 2019 (trang bị chặn, chỉ có tóm tắt thứ cấp). Link movingmedicine.ac.uk và peerj.com trả 403 với bot nhưng là địa chỉ thật.
- Giá trị đạm USDA trong ảnh `dam-trong-thuc-pham` (trứng 13, sữa chua Hy Lạp 10, heo nạc 27 mỗi 100 g) ghi từ trí nhớ, nhãn là "ước lượng"; chưa tra từng mục.
- Ảnh chưa chạy lại `npm run anh` (không đổi spec lần này).
