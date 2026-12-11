# Hướng dẫn viết bài blog (cho người và AI)

## File
- Bài: `src/content/blog/<slug>.md`. Slug không dấu, gạch nối, ngắn (vd `creatine-co-hai-than-khong`).
- Ảnh: khai báo trong `tools/anh/specs/<slug>.json`, chạy `npm run anh` để tạo ra `public/assets/blog/<slug>/*.webp`. Không tự đặt file ảnh khác.
- Kiểm tra: `npm run kiem-tra` (đếm từ, ảnh, spec, tên bài tập).

## Frontmatter
```yaml
---
title: "Creatine có hại thận không? Nghiên cứu nói gì"   # ≤ 65 ký tự
description: "..."           # 140–160 ký tự, nói rõ bài trả lời gì
category: thuc-pham-bo-sung  # dan-van-phong | lich-tap | dinh-duong | thuc-pham-bo-sung | ai-tap-luyen | the-hinh | suc-khoe
date: 2026-12-11
cover: /assets/blog/<slug>/cover.webp
coverAlt: "mô tả ảnh bìa"
featured: false              # true cho tối đa 1 bài mỗi danh mục
---
```

## Thân bài
- **≥ 1300 từ** (đếm theo khoảng trắng, không tính frontmatter). Mục tiêu 1400–1800.
- Mở bài 2–4 câu bằng một tình huống thật của dân văn phòng, rồi trả lời ngay câu hỏi chính (người đọc biết đáp án trong 30 giây đầu).
- Ngay sau mở bài: khối tóm tắt `> **Tóm nhanh:** ...` 2–4 ý ngắn.
- H2 (`##`) cho từng phần, H3 khi cần. Có ít nhất 1 bảng markdown khi hợp nội dung.
- Có phần làm được ngay: các bước, lịch, ví dụ số cụ thể (người 65 kg ăn bao nhiêu đạm…).
- Cuối bài: `## Câu hỏi thường gặp` 3 câu (`### Câu hỏi?` + trả lời 2–4 câu), rồi `## Nguồn tham khảo` liệt kê nguồn có link.
- 2–3 ảnh trong thân bài (ngoài ảnh bìa): `![alt mô tả rõ](/assets/blog/<slug>/<ten>.webp)` đặt ở nơi ảnh giúp hiểu nhất.
- Link nội bộ khi hợp: công cụ `/cong-cu/tdee/`, `/cong-cu/bmi/`, `/cong-cu/giao-an/`, bài khác `/blog/<slug>/`. Không link tới bài chưa có trong danh sách.
- Câu kết mời nhẹ nhàng (nhắn Zalo nếu muốn được xem tư thế/lên lịch riêng), một câu thôi.

## Giọng văn
- Coach Nghĩa: từng làm lập trình viên AI hơn 10 năm, ngồi bàn 8 tiếng/ngày, đau lưng mỏi cổ, rồi chuyển sang làm PT. Xưng **mình**, gọi người đọc **bạn**. Giọng **dứt khoát, mạnh mẽ**: nói thẳng kết luận, câu ngắn, động từ mạnh, khuyên rõ "làm cái này, bỏ cái kia". Không giọng giáo viên dỗ dành, không rào đón dài dòng. Tinh thần **đồng hành, không áp lực**: nói chuyện bằng số đo và kết quả, không dọa, không chê, không ép. Vẫn tôn trọng người đọc và trung thực về giới hạn bằng chứng.
- Không bịa trải nghiệm cá nhân cụ thể (số kg đã giảm, khách hàng tên X, năm nào làm gì). Được nói chung: "hồi còn ngồi code cả ngày, mình cũng…".
- Không "mùi AI": tránh mở bài kiểu "Trong thời đại ngày nay", "Hãy cùng tìm hiểu", "Tóm lại"; tránh gạch ngang dài (—) và liệt kê ba vế liên tục; không lặp ý; câu có nhịp dài ngắn khác nhau.
- Không hứa kết quả ("giảm 5 kg trong 2 tuần", "chắc chắn"). Nói khoảng và điều kiện.
- Bài về sức khỏe, đau, thuốc, bổ sung: ghi rõ khi nào cần đi khám, câu "bài viết không thay thế tư vấn y tế" ở cuối. Bệnh nền (thận, tim, thai kỳ, thoát vị) thì hỏi bác sĩ.

## Số liệu
- Chỉ dùng số có nguồn: ISSN position stands, Examine.com, NIH ODS, WHO, meta-analysis, hướng dẫn của Viện Dinh dưỡng Quốc gia. Ghi tên nguồn + năm ngay trong câu.
- Calo món Việt: ghi là ước lượng, có khoảng (vd "cơm tấm sườn khoảng 600–750 kcal tùy phần").
- Không chắc thì không viết số.

## Spec ảnh `tools/anh/specs/<slug>.json`
Mảng các ảnh. `file` phải khớp đường dẫn trong bài. Luôn có `cover.webp`.
```json
[
  { "file": "cover.webp", "type": "cover", "prompt": "English photo prompt, Asian person, dark moody gym or office, no text" },
  { "file": "bang-lieu.webp", "type": "table", "title": "Liều creatine theo nghiên cứu", "head": ["Cách dùng", "Liều", "Ghi chú"], "rows": [["Duy trì", "3–5 g/ngày", "đơn giản nhất"]], "note": "Nguồn: ISSN 2017" },
  { "file": "dam.webp", "type": "bars", "title": "Đạm trong 100 g", "unit": "g", "items": [{ "label": "Ức gà", "value": 31 }], "note": "Nguồn: USDA" },
  { "file": "cac-buoc.webp", "type": "steps", "title": "5 việc làm giữa giờ", "items": ["Đứng dậy mỗi 45 phút", "..."] },
  { "file": "squat.webp", "type": "exercise", "id": "Barbell_Squat", "label": "Squat với thanh đòn", "cues": ["Lưng thẳng", "Gối theo mũi chân"] }
]
```
- `exercise.id` phải có trong `tools/anh/exercise-names.txt` (cột đầu). Ảnh ghép tư thế bắt đầu và kết thúc.
- Bài lịch tập: ít nhất 2 ảnh `exercise`. Bài khác: ưu tiên infographic (`table`, `bars`, `steps`) đúng số liệu trong bài.
- Chữ trong infographic ngắn: tiêu đề ≤ 48 ký tự, mỗi ô ≤ 28 ký tự, tối đa 7 dòng.

## Chấm điểm (thang 10, cần ≥ 9)
| Tiêu chí | Điểm |
|---|---|
| Chính xác, có nguồn, không bịa | 3 |
| Hữu ích, làm theo được ngay | 2 |
| Giọng tự nhiên, dễ đọc, không mùi AI | 2 |
| Cấu trúc, tiêu đề, mô tả, SEO | 1.5 |
| An toàn, không hứa hẹn, cảnh báo đúng chỗ | 1 |
| Ảnh đúng ý, đủ 2–3 ảnh | 0.5 |
