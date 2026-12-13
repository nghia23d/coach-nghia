---
title: "App AI đếm calo qua ảnh chụp có chính xác không?"
description: "Nghiên cứu trên 114 ảnh bữa ăn cho thấy AI nhận món tốt nhưng ước lượng thấp khẩu phần. Cách dùng app đếm calo bằng ảnh mà không bị lệch quá xa."
category: ai-tap-luyen
date: 2026-11-21
updated: 2026-12-13
cover: /assets/blog/app-ai-dem-calo-chup-anh-co-chinh-xac/cover.webp
coverAlt: "Điện thoại chụp đĩa cơm gà đặt trên bàn, màn hình hiển thị khung nhận diện món"
featured: false
---
AI nhận ra món khá tốt, nhưng ước lượng lượng thì yếu và hay thấp hơn thực tế. Ảnh chụp từ trên xuống không cho thấy độ sâu của tô, lượng dầu, đường, nước sốt. Coi con số đó là ước lượng thô để theo dõi xu hướng. Đừng coi là số đo.

Bạn chụp tô phở, app hiện ngay "520 kcal, 28 g đạm" trong hai giây. Tiện thật. Hôm sau bạn chụp tô phở ở quán khác, thêm một đĩa quẩy, và con số gần như không đổi. Nó đang nhìn cái gì vậy?

> **Tóm nhanh:**
> - O'Hara và cộng sự (Nutrients, 2025): ChatGPT-4 nhận đúng món 93%, nhưng ước lượng thấp 11 trong 16 chất dinh dưỡng và sai nhiều ở khẩu phần vừa và lớn.
> - Nghiên cứu ChatGPT-5 (Nutrients, 2025): thêm chữ về nguyên liệu và lượng thì sai số giảm. Bỏ ảnh đi thì kém hơn.
> - Dùng để so sánh tương đối giữa các bữa thì được. Dùng để tính từng kcal thì dễ sai.

## Nghiên cứu cụ thể nói gì

O'Hara và cộng sự (Nutrients, 2025) cho ChatGPT-4 xem 114 ảnh bữa ăn lấy từ dữ liệu khảo sát ăn uống quốc gia, rồi so với giá trị đã biết của 16 chất dinh dưỡng. Mình tóm lại các điểm đáng nhớ:

- Nhận diện món: độ chính xác (precision) 93,0%.
- Khối lượng: khớp tốt với khẩu phần nhỏ, nhưng kém khớp ở khẩu phần vừa và lớn.
- Dinh dưỡng: 10 trong 16 chất kém khớp, 13 chất chênh hơn 10% so với thực tế, và 11 chất bị ước lượng thấp.
- Xếp hạng bữa ăn: tương quan ở mức đủ dùng đến tốt (r từ 0,29 đến 0,83), nên so bữa nào "nặng" hơn bữa nào khá ổn.
- So với 7 chuyên gia dinh dưỡng trên 38 ảnh, mức đồng thuận chỉ ở mức trung bình (ICC 0,31 đến 0,67).

Điều này khớp với cách các app hoạt động. Nó "biết" đây là cơm gà, rồi tra bảng thành phần cho một khẩu phần trung bình. Bữa của bạn to hay nhỏ hơn mức trung bình thì lệch tương ứng.

Nghiên cứu thứ hai (Rodríguez-Jiménez và cộng sự, Nutrients, 2025) thử ChatGPT-5 trên 195 món ở bốn mức thông tin: chỉ ảnh, ảnh kèm mô tả, ảnh kèm danh sách nguyên liệu có lượng, và chỉ danh sách nguyên liệu không ảnh. Sai số giảm dần khi thêm thông tin chữ, và tăng lại khi bỏ ảnh. Nghĩa là ảnh và chữ bổ sung cho nhau.

Lưu ý trung thực: hai nghiên cứu không nhắm vào món Việt, và các mô hình đã được cập nhật nhiều lần. Chưa có nghiên cứu mình tìm thấy kiểm tra riêng món Việt. Món có nước lèo, nước sốt, nhiều lớp như bún bò, cơm tấm, bánh mì thường khó hơn.

![Ảnh minh họa: Người chụp ảnh tô bún bò bằng điện thoại.](/assets/blog/app-ai-dem-calo-chup-anh-co-chinh-xac/ket-qua-nghien-cuu.webp)

## Vì sao ảnh chụp khó ước lượng calo

Là dân từng làm AI, mình giải thích bằng ngôn ngữ đầu vào đầu ra. Ảnh là dữ liệu 2D, còn calo phụ thuộc vào thể tích, mật độ và thành phần. Ba thứ nhìn không ra:

- **Dầu, mỡ, đường:** một đĩa cơm chiên có thể chênh vài trăm kcal tùy lượng dầu, mà mắt thường cũng không thấy.
- **Độ sâu và thể tích:** chén cơm đầy hay vơi nhìn từ trên xuống gần như giống nhau.
- **Thành phần ẩn:** nước hầm xương, nước chấm, sốt béo, bơ trong bánh.

Con người cũng không giỏi chuyện này. Nghiên cứu kinh điển của Lichtman và cộng sự (New England Journal of Medicine, 1992) đo trên 10 người béo phì tự nhận là "ăn ít mà không giảm cân". Họ khai thấp hơn lượng ăn thật trung bình 47% và khai cao hơn 51% lượng vận động. Mẫu nhỏ, nhóm đặc biệt, nhưng đủ để thấy tự ước lượng cũng sai nhiều. Đừng đòi AI hoàn hảo hơn người.

## Cách dùng app đếm calo bằng ảnh cho ra số tin được hơn

1. **Chụp kèm vật tham chiếu.** Đặt thìa, đũa hoặc bàn tay cạnh đĩa để AI (và bạn) thấy tỷ lệ.
2. **Thêm chữ.** Gõ nguyên liệu chính và cách nấu: "cơm tấm, 1 miếng sườn nướng, có mỡ hành, thêm trứng ốp la".
3. **Sửa thủ công khẩu phần.** Hầu hết app cho chỉnh gram hoặc chén. Đây là bước đáng thời gian nhất.
4. **Cân thử một vài lần.** Cân chén cơm quen thuộc của bạn 3 lần, ghi lại số gram. Sau đó bạn không cần cân nữa.
5. **Nhìn trung bình 7 ngày, không nhìn từng bữa.** Sai số lẻ tẻ sẽ bù trừ nhau phần nào, nhưng sai số thiên lệch (luôn thấp) thì không. Vì AI hay ước lượng thấp, hãy cộng thêm một biên an toàn nếu bạn đang cố giảm mỡ mà cân không xuống.

Nếu app của bạn cho gõ chữ, có thể dán prompt này để AI ước lượng theo khoảng thay vì một số tròn:

```text
Mình vừa ăn: [cơm tấm, 1 miếng sườn nướng cỡ lòng bàn tay, 1 chén cơm đầy, mỡ hành, 1 trứng ốp la, ít đồ chua].
Hãy ước lượng calo và đạm theo khoảng (thấp nhất đến cao nhất), nêu giả định về khẩu phần và lượng dầu.
Nói rõ phần nào bạn không chắc. Đây chỉ là ước lượng để theo dõi xu hướng, không phải số đo, và không dùng cho chế độ ăn điều trị.
```

![Ảnh minh họa: Người chụp ảnh đĩa cơm trưa bằng điện thoại](/assets/blog/app-ai-dem-calo-chup-anh-co-chinh-xac/cach-dung.webp)

## Thử nhanh tại nhà để biết app của bạn lệch bao nhiêu

Mình hay làm một bài kiểm tra nhỏ, giống viết unit test cho đoạn code mới. Chọn 3 món bạn ăn thường xuyên, ví dụ chén cơm, một miếng ức gà hoặc cá, và một quả trứng. Cân từng món bằng cân bếp, tra calo và đạm trên nhãn hoặc bảng thành phần, rồi chụp đúng khẩu phần đó cho app đoán. So hai con số. Nếu app luôn thấp hơn một khoảng khá đều (ví dụ 15 đến 20%) thì bạn biết cần cộng bù khi đọc kết quả. Nếu lúc cao lúc thấp, app chỉ dùng được để xem xu hướng rất thô. Làm một lần mất 15 phút, và bạn không còn phải tin hay không tin một cách mù mờ.

## Khi nào nên và không nên dùng

| Tình huống | Có nên dùng? | Lý do |
|---|---|---|
| Muốn biết bữa nào "nặng" hơn bữa nào | Có | Xếp hạng tương đối khá khớp |
| Ghi lại thói quen ăn trong 1 tuần | Có | Nhận ra mẫu hình, không cần chính xác |
| Cắt calo chặt để giảm mỡ | Cẩn thận | Sai số thiên lệch thấp dễ làm bạn ăn dư |
| Tính đạm cho người tập nặng | Cẩn thận | Nhiều chất chênh hơn 10% so với thực tế |
| Người có tiểu đường, bệnh thận | Không dựa vào | Cần chuyên gia dinh dưỡng |

## Kết hợp với con số của riêng bạn

Cách bền nhất mình thấy: tính nhu cầu bằng [công cụ TDEE](/cong-cu/tdee/), dùng app ảnh để ghi nhanh, rồi kiểm tra bằng cân nặng trung bình tuần. Cân nặng là phép đo thật. Calo từ ảnh chỉ là phép đoán. Nếu hai thứ mâu thuẫn, tin cân nặng và chỉnh phép đoán. Mình sẽ hướng dẫn cách ghi và đọc cân nặng trong bài [theo dõi tiến độ bằng bảng tính và AI](/blog/theo-doi-tien-do-tap-bang-bang-tinh-va-ai/). Nếu muốn dùng chữ thay ảnh, đọc [prompt lên thực đơn món Việt](/blog/prompt-chatgpt-thuc-don-mon-viet/).

Đừng quên: ghi calo quá chặt có thể làm một số người căng thẳng với đồ ăn. Nếu bạn thấy lo âu, né bữa ăn xã hội, hoặc có tiền sử rối loạn ăn uống, hãy dừng đếm calo và nói chuyện với chuyên gia.

## Câu hỏi thường gặp

### App AI đếm calo nào chính xác nhất?

Mình không có số liệu để xếp hạng các app cụ thể, và app thay đổi liên tục. Nghiên cứu chỉ kiểm tra mô hình ngôn ngữ nói chung chứ không so từng app. Hãy tự thử với vài món bạn đã cân.

### Có nên tin con số đạm AI ước lượng không?

Nghiên cứu của O'Hara thấy phần lớn chất dinh dưỡng chênh hơn 10% so với thực tế, nên đừng coi con số đạm AI đưa là chắc. Nếu cần đạm chính xác, hãy dựa vào nhãn sản phẩm và bảng thành phần.

### AI ước lượng thấp thì tôi nên làm gì?

Thêm thông tin chữ, chỉnh khẩu phần thủ công, và nhìn xu hướng cân nặng. Nếu cân không giảm dù app báo bạn ăn thiếu, rất có thể số ăn thật cao hơn số app ghi.

Bài viết không thay thế tư vấn y tế hay dinh dưỡng. Nếu muốn mình xem nhật ký ăn tập của bạn, nhắn Zalo cho mình.

## Nguồn tham khảo

- O'Hara C, Kent G, Flynn AC, Gibney ER, Timon CM. An Evaluation of ChatGPT for Nutrient Content Estimation from Meal Photographs. Nutrients, 2025;17(4):607: [pmc.ncbi.nlm.nih.gov/articles/PMC11858203](https://pmc.ncbi.nlm.nih.gov/articles/PMC11858203/)
- Rodríguez-Jiménez M và cộng sự. Image-Based Dietary Energy and Macronutrients Estimation with ChatGPT-5: Cross-Source Evaluation Across Escalating Context Scenarios. Nutrients, 2025;17(22):3613: [pmc.ncbi.nlm.nih.gov/articles/PMC12655113](https://pmc.ncbi.nlm.nih.gov/articles/PMC12655113/)
- Lichtman SW và cộng sự. Discrepancy between self-reported and actual caloric intake and exercise in obese subjects. N Engl J Med, 1992: [pubmed.ncbi.nlm.nih.gov/1454084](https://pubmed.ncbi.nlm.nih.gov/1454084/)
