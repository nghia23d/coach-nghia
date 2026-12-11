# Chấm điểm danh mục dan-van-phong (10 bài)

| Bài | Điểm trước | Điểm sau | Đã sửa gì |
|---|---|---|---|
| cach-ngoi-dung-tu-the-may-tinh | 8,3 | 9,1 | Sửa loại bài Slater, bỏ số góc 100-135 độ, thêm dòng của Nghĩa |
| dan-van-phong-can-bao-nhieu-calo | 8,6 | 9,2 | Sửa khoảng calo, dẫn Frankenfield đúng ý, bỏ câu lặp |
| giam-can-cho-dan-van-phong | 8,4 | 9,1 | Dẫn Buffey và Hall đúng, đặt lại ảnh, bỏ ý cardio vô căn cứ |
| moi-co-vai-gay-bai-gian-co-5-phut | 8,0 | 9,1 | Sửa kết luận Cochrane: kéo giãn đơn thuần bằng chứng thấp |
| moi-mat-do-man-hinh-quy-tac-20-20-20 | 8,4 | 9,1 | Sửa PMID Singh, gọn mở bài, chuyển ảnh về mục đi khám |
| ngoi-nhieu-co-sao-bao-lau-nen-dung-day | 8,2 | 9,1 | Bổ sung ngoại lệ xem TV, sửa số kcal đứng, sửa PMID Buffey |
| ngoi-nhieu-dau-lung-5-viec-lam-giua-gio | 8,5 | 9,2 | Shrestha chỉ đo thời gian ngồi, sửa PMID, hạ giọng khẳng định |
| tap-10-phut-tai-ban-lam-viec | 8,3 | 9,0 | Thêm số liệu Stamatakis, sửa PMID và tên ACSM, nêu rõ "mạnh" |
| tap-sau-gio-lam-giu-nang-luong-ngu-du | 8,6 | 9,0 | Hạ giọng về giờ tập và mức 150 phút, làm rõ loại nghiên cứu |
| thoat-vi-dia-dem-tap-gym-khi-nao-duoc | 8,7 | 9,2 | Thêm số liệu Brinjikji, dòng của Nghĩa, đưa cảnh báo lên |

Điểm là tự chấm theo rubric trong docs/viet-blog.md sau khi đã kiểm nguồn; `node tools/kiem-tra.mjs` đạt 10/10 bài.

## Sự thật đã sửa hoặc bỏ

- PMID sai trong nguồn (trỏ tới bài khác hẳn): Singh 2023 Cochrane (37306513 là bài về trẻ nhỏ, đúng là 37593770); Buffey 2022 (35113389 là bài về đạm, đúng là 35147898); Stamatakis 2022 (36284168 là bài về bột sắt, đúng là 36482104). Sửa ở 4 bài.
- Slater 2019 JOSPT là bài quan điểm (Viewpoint), không phải tổng quan; đã sửa chữ và link sang PubMed.
- Gross 2015 Cochrane: kéo giãn đơn thuần bằng chứng thấp, lợi ích chính ở tăng sức mạnh (cổ mạn tính). Bài cũ nói kéo giãn kết hợp giảm đau "vừa phải" chung chung.
- Shrestha 2018 Cochrane đo thời gian ngồi (bàn đứng giảm khoảng 100 phút/ngày, bằng chứng thấp), không đo đau lưng; bài cũ ngầm hiểu là đau.
- ACSM 2009: tên bài sai ("Resistance training for health and fitness"), đúng là "Progression models in resistance training for healthy adults".
- Ekelund 2016: thêm ngoại lệ xem TV nhiều (nguy cơ chỉ giảm bớt); bỏ cách nói "nhóm ngồi ít" mơ hồ.
- Năng lượng đứng so với ngồi: bài cũ "vài chục kcal/giờ", đúng là khoảng 0,15 kcal/phút (khoảng 9 kcal/giờ), Saeidifard 2018.
- Bỏ: "ngồi 100-135 độ không tăng tải cột sống" (không nguồn); "đi bộ ít làm thèm ăn bù hơn cardio nặng" (không nguồn); "thói quen gắn giờ sống lâu hơn" (không nguồn); khoảng 1.500 kcal hạ thành 1.400 cho khớp công thức.
- Sửa số học: tổng phút vận động trong lịch đứng dậy (45-85, không phải 90) và lịch nghỉ lưng (20-35, không phải 15-25); bỏ nhận định lịch nhẹ "tiến gần mốc 60 phút vừa của Ekelund".
- Tuyên bố "WHO 150-300 phút nằm trong dải của lịch tuần mẫu" hạ thành "tiến gần".

## Còn chưa chắc

- OSHA (osha.gov/etools/computer-workstations) và jospt.org trả 403 với curl (chặn bot), chưa mở được bằng trình duyệt; Slater/Blanpied đã đổi sang PubMed, OSHA giữ nguyên.
- Saeidifard 2018 dùng link DOI (chưa lấy được PMID do bị giới hạn truy vấn).
- Một số mốc thực hành (đứng dậy 30-45 phút, giảm 0,5-1% cân/tuần, calo món Việt) là thực hành chung, có ghi rõ là ước lượng hoặc gợi ý.
- Chưa chạy lại `npm run anh`: không đổi số liệu infographic nào, nên spec giữ nguyên.
