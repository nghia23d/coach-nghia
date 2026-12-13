---
title: "Theo dõi tiến độ tập bằng bảng tính và AI: mẫu dùng ngay"
description: "Bảng tính 7 cột, công thức trung bình 7 ngày và prompt đưa nhật ký cho AI đọc xu hướng. Cách theo dõi cân nặng, tạ, ăn ngủ mà không bị ám ảnh con số."
category: ai-tap-luyen
date: 2026-12-01
updated: 2026-12-13
cover: /assets/blog/theo-doi-tien-do-tap-bang-bang-tinh-va-ai/cover.webp
coverAlt: "Màn hình laptop hiển thị bảng tính theo dõi cân nặng và mức tạ cạnh quyển sổ tập"
featured: false
---
Một bảng tính 7 cột, mỗi ngày 1 phút, cộng một prompt gửi AI mỗi 2 tuần là đủ để biết bạn đang tiến, đứng yên hay lùi. Bí quyết không nằm ở công cụ. Nó nằm ở việc nhìn trung bình tuần, bỏ qua từng ngày.

Bạn tập được 6 tuần. Bạn cảm thấy khỏe hơn, nhưng cân nặng sáng nay lại tăng 1 kg so với hôm qua và bạn bắt đầu nghi ngờ mọi thứ. Hồi còn làm lập trình, mình thấy một hệ thống không có log thì không ai debug được. Cơ thể cũng vậy: không có nhật ký thì mọi cảm giác chỉ là ý kiến.

> **Tóm nhanh:**
> - Ghi 7 thứ: ngày, cân nặng sáng, giờ ngủ, số bước, buổi tập và mức tạ chính, bữa ăn có đạt mục tiêu đạm không, cảm giác (1 đến 5).
> - Tính trung bình 7 ngày cho cân nặng. Cân nặng một ngày dao động theo nước, muối, ăn tối và giấc ngủ, nên một ngày không nói lên nhiều.
> - Dán nhật ký cho AI để nó nhận xét xu hướng, nhưng bạn tự kiểm tra phép tính và bác bỏ chỗ nó suy diễn quá đà.

## Vì sao một bảng tính thắng nhiều app

App chỉ cho bạn xem những gì nhà phát triển nghĩ bạn cần. Bảng tính là của bạn: thêm cột, bớt cột, xuất file, đưa cho AI hoặc cho PT xem. Nó cũng chịu được việc app đóng cửa hay đổi giá. Với nhiều người, ghi tay 1 phút còn tạo ra thói quen nhìn lại cơ thể, thứ mà app tự động đồng bộ không làm được.

## 7 cột nên có

| Cột | Ghi gì | Mẹo |
|---|---|---|
| Ngày | dd/mm | Một dòng mỗi ngày, kể cả ngày nghỉ |
| Cân nặng sáng (kg) | Sau khi đi vệ sinh, trước ăn | Cùng cân, cùng giờ |
| Giờ ngủ | Giờ đi ngủ và thức dậy | Cần ước lượng thôi |
| Số bước | Từ điện thoại hoặc đồng hồ | Xu hướng, không cần chính xác |
| Buổi tập | Có/không, tên buổi, mức tạ bài chính | Bài chính, ví dụ squat 3x8 với 30 kg |
| Đạm đạt mục tiêu? | Có / gần đủ / không | Không cần ghi gram mỗi ngày |
| Cảm giác (1 đến 5) | Năng lượng, đau nhức | Thêm ghi chú ngắn |

Bảng này cố tình nhẹ. Càng nhiều cột, bạn càng bỏ sớm. Mình đã thấy nhiều người làm bảng 20 cột và bỏ sau 5 ngày.

![Ảnh minh họa: Người xem nhật ký tập luyện bên bàn làm việc.](/assets/blog/theo-doi-tien-do-tap-bang-bang-tinh-va-ai/bang-7-cot.webp)

## Công thức để nhìn xu hướng

Giả sử cân nặng nằm ở cột B, dòng 2 trở đi. Ở cột H (trung bình 7 ngày), từ dòng 8 trở xuống, nhập:

```text
=AVERAGE(B2:B8)
```

Kéo công thức xuống. Mỗi dòng sẽ tính trung bình của 7 ngày gần nhất. Cột I (thay đổi so với tuần trước), từ dòng 15:

```text
=H15-H8
```

Kết quả là thay đổi của trung bình tuần so với một tuần trước. Cách này lọc bớt biến động ngày. Công thức dùng được ở Google Sheets và Excel. Bạn có thể thêm một đồ thị đường cho cột H.

Ngày nào quên cân thì để trống, đừng điền số 0. AVERAGE bỏ qua ô trống, nên trung bình vẫn đúng với số ngày bạn thật sự có. Dòng nào mới có 3 ngày dữ liệu thì xem như chưa đáng tin.

Vì sao làm vậy? Cân nặng hằng ngày dao động do nước, muối, lượng thức ăn chưa tiêu hóa và nhiều thứ khác. Mình không có một con số nghiên cứu để trích ở đây, nhưng bạn tự thấy khi cân nhiều ngày liền: có ngày tăng rồi giảm lại gần như không liên quan đến chuyện ăn thật. Trung bình tuần phản ánh xu hướng thật hơn.

## Ví dụ đọc một bảng 3 tuần

Số dưới đây là minh họa, không phải của ai cả. Giả sử trung bình cân nặng ba tuần là 70,8, 70,6 và 70,7 kg, trong khi mức squat đi từ 30 kg lên 32,5 kg và cảm giác giữ ở 3 trên 5.

| Tuần | Cân TB (kg) | Squat 3x8 | Giờ ngủ TB | Cảm giác TB |
|---|---|---|---|---|
| 1 | 70,8 | 30 kg | 0h10 | 3 |
| 2 | 70,6 | 30 kg | 0h20 | 3 |
| 3 | 70,7 | 32,5 kg | 23h50 | 3 |

Cân nặng gần như đứng yên, nhưng tạ tăng. Nếu mục tiêu của bạn là khỏe hơn, đó là tín hiệu tốt. Nếu mục tiêu là giảm mỡ, đây là lúc kiểm lại khẩu phần thật, chứ chưa phải lúc cắt thêm calo. Người ta hay tin trí nhớ về bữa ăn của mình, và trí nhớ hay sai. Lichtman và cộng sự (NEJM, 1992) theo dõi 10 người béo phì tin rằng mình ăn rất ít mà không giảm cân. Họ khai thấp hơn lượng ăn thật trung bình 47%, và khai cao hơn 51% lượng vận động. Mẫu nhỏ và nhóm đặc biệt, nên đừng suy ra cho mọi người. Nhưng nó đủ để bạn nghi ngờ trí nhớ của chính mình trước khi nghi ngờ cơ thể.

## Quy tắc đọc kết quả

- **Đứng yên 2 tuần liền** khi đang cố giảm mỡ: kiểm tra lại khẩu phần thật, vì ước lượng calo thường lệch (xem bài [app AI đếm calo bằng ảnh](/blog/app-ai-dem-calo-chup-anh-co-chinh-xac/)). Chưa vội cắt thêm.
- **Cân nặng tăng nhẹ nhưng mức tạ tăng**: có thể bạn đang lên cơ hoặc giữ nước sau khi tập nặng. Nhìn thêm vòng eo và cảm giác.
- **Mức tạ đứng yên 3 đến 4 tuần, ngủ ít, cảm giác 2 trên 5**: nghi ngờ thiếu nghỉ hoặc thiếu ăn, không phải thiếu ý chí.
- **Đau kéo dài hơn vài ngày, đau nhói, tê**: dừng, đi khám.

Để biết khung năng lượng nền, dùng [công cụ TDEE](/cong-cu/tdee/), và đối chiếu số liệu cân nặng với [công cụ BMI](/cong-cu/bmi/) nếu muốn xem tham chiếu chung (BMI không phản ánh tỷ lệ cơ và mỡ, nên đừng đọc nó như chân lý).

## Đưa nhật ký cho AI đọc

Sau 2 hoặc 4 tuần, xuất bảng ra text, dán vào ChatGPT. Prompt:

```text
Đây là nhật ký tập luyện 4 tuần của mình, dạng bảng:
[dán bảng, có các cột ngày, cân nặng, giờ ngủ, số bước, buổi tập, đạm, cảm giác]

Mục tiêu: [giảm mỡ từ từ / tăng cơ].
Hãy làm các việc sau:
1. Tính trung bình cân nặng từng tuần và thay đổi giữa các tuần. Ghi rõ phép tính để mình kiểm tra.
2. Chỉ ra mối liên hệ có thể có giữa giờ ngủ, cảm giác và việc có đi tập hay không. Nói rõ đây chỉ là tương quan từ dữ liệu ít, không kết luận nhân quả.
3. Đề xuất tối đa 2 thay đổi nhỏ cho 2 tuần tới.
4. Liệt kê thông tin còn thiếu để kết luận chắc hơn.
5. Không chẩn đoán bệnh. Nếu có dấu hiệu cần đi khám, nói thẳng.
```

Bạn cũng có thể dán dạng CSV, mỗi dòng một ngày, các cột cách nhau bằng dấu phẩy. Dân code quen định dạng này, và AI đọc nó ổn hơn bảng chụp màn hình. Đừng dán thông tin định danh nào ngoài số liệu. Hai chỗ bạn phải tự kiểm. Một, phép tính: mô hình ngôn ngữ hay sai số học khi bảng dài, nên hãy đối chiếu với cột trung bình trong bảng tính. Hai, suy diễn: dữ liệu 28 dòng không đủ để kết luận "ngủ trễ làm bạn giảm hiệu suất". Nó chỉ gợi ý để bạn thử.

![Ảnh minh họa: Người xem tiến độ tập luyện bên máy tính và sổ tay](/assets/blog/theo-doi-tien-do-tap-bang-bang-tinh-va-ai/vong-lap.webp)

## Vòng lặp 2 tuần

Đây là vòng lặp mình thấy dễ giữ nhất:

1. Mỗi ngày: nhập một dòng (1 phút).
2. Mỗi 14 ngày: nhìn trung bình tuần, dán cho AI đọc.
3. Chọn đúng 1 thay đổi để thử (ví dụ đi ngủ sớm 30 phút, hoặc thêm 1.000 bước, hoặc tăng đạm bữa sáng).
4. Hai tuần sau so lại.

Chỉ đổi một thứ mỗi lần. Giống debug: đổi 5 thứ cùng lúc thì không biết thứ nào có tác dụng.

## Khi nào việc theo dõi trở thành gánh nặng

Một số người thấy con số làm họ lo, cân hằng ngày làm tâm trạng lên xuống, hoặc bắt đầu né các bữa ăn xã hội. Nếu bạn nhận ra mình như vậy, hãy giảm tần suất cân xuống 2 đến 3 lần mỗi tuần hoặc ngưng ghi cân nặng, tập trung vào mức tạ và cảm giác. Có tiền sử rối loạn ăn uống thì nên trao đổi với chuyên gia trước khi bắt đầu theo dõi cân nặng và calo.

Việc theo dõi nên giúp bạn tập đều hơn, không phải làm bạn căng thẳng.

## Câu hỏi thường gặp

### Nên cân mỗi ngày hay mỗi tuần?

Cân mỗi ngày rồi lấy trung bình 7 ngày cho dữ liệu mượt hơn. Nếu cân hằng ngày làm bạn khó chịu, cân 2 đến 3 lần một tuần vào cùng giờ cũng dùng được.

### Có thể để AI tự theo dõi giúp không?

Không nên để AI "nhớ" thay bạn. Cuộc trò chuyện có thể mất hoặc quên chi tiết. Dữ liệu gốc nên nằm ở bảng của bạn, AI chỉ đọc bản dán vào.

### Cần theo dõi bao lâu?

Ít nhất 4 đến 8 tuần để thấy xu hướng. Sau đó có thể giảm bớt cột để duy trì nhẹ nhàng.

Bài viết không thay thế tư vấn y tế. Nếu muốn có người xem nhật ký của bạn cùng lịch tập, nhắn Zalo cho mình.

## Nguồn tham khảo

- Kiến thức về bảng tính: tài liệu Google Sheets, hàm AVERAGE: [support.google.com/docs/answer/3093615](https://support.google.com/docs/answer/3093615)
- Khung tham chiếu: công cụ [TDEE](/cong-cu/tdee/) và [BMI](/cong-cu/bmi/) trên trang này
- Lichtman SW, Pisarska K, Berman ER và cộng sự. Discrepancy between self-reported and actual caloric intake and exercise in obese subjects. N Engl J Med, 1992: [pubmed.ncbi.nlm.nih.gov/1454084](https://pubmed.ncbi.nlm.nih.gov/1454084/)
