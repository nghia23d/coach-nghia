---
title: "App AI chấm tư thế tập: dùng được tới đâu"
description: "App dùng camera điện thoại để chấm tư thế squat, deadlift có tiện nhưng sai số theo góc quay. Xem nghiên cứu, 5 giới hạn và cách quay video để tự kiểm tra."
category: ai-tap-luyen
date: 2026-12-04
updated: 2026-12-13
cover: /assets/blog/app-ai-kiem-tra-tu-the-tap-gioi-han/cover.webp
coverAlt: "Điện thoại đặt trên giá ba chân quay một người đang squat với thanh đòn trong phòng tập"
featured: false
---
App chấm tư thế chỉ là cái gương thông minh. Dùng nó để xem lại video và bắt lỗi lớn (lưng tròn nhiều, gối đổ vào trong rõ). Đừng dùng nó thay người xem trực tiếp, nhất là khi tạ nặng hoặc khi bạn đang đau.

Bạn đặt điện thoại ở góc phòng, quay một set squat, và app hiện lên các đường nối khớp màu xanh kèm điểm "tư thế 82/100". Nhìn rất thuyết phục. Nhưng điểm đó dựa trên cái gì, và nếu bạn đặt điện thoại lệch 30 độ thì điểm có thay đổi không? Câu hỏi này nghề cũ của mình dạy mình phải hỏi: mô hình nhìn vào dữ liệu gì, và dữ liệu đó thiếu gì.

> **Tóm nhanh:**
> - Góc quay đổi kết quả. Baldinger 2025 (16 người, OpenPose): camera phía trước bên trái lệch 23,8 độ, các góc khác 14 đến 15 độ. Góc tốt nhất vẫn lệch.
> - Khớp bị che khuất sai gấp đôi khớp nhìn thấy (Wade 2023).
> - Quay để xem lại, đừng tin điểm số. Đau hoặc tạ nặng thì nhờ người có chuyên môn xem.

## App chấm tư thế hoạt động thế nào

Phần lớn app dùng một mô hình ước lượng tư thế (pose estimation): đưa vào ảnh hoặc video, mô hình đoán vị trí của khoảng 17 đến 33 điểm trên cơ thể như vai, hông, gối, cổ chân. Từ đó app tính góc khớp và so với quy tắc (ví dụ gối không vượt quá mức nào, lưng giữ trung tính). Thuật ngữ dân lập trình hay dùng: đây là bài toán suy ra cấu trúc 3D từ ảnh 2D, nên vốn có chỗ mù.

Chỗ mù đó gồm: bộ phận bị che (tạ, tay, quần áo rộng), chiều sâu (camera không biết gối đi ra phía trước hay vào trong nếu quay từ bên), và những thứ không nhìn thấy trên ảnh như bạn có siết cơ bụng hay không, bàn chân có bám sàn thật không.

## Nghiên cứu nói gì

Baldinger và cộng sự (Sensors, 2025) cho 16 người tập bài lunge bước tới, quay từ bốn góc, rồi so OpenPose (một mô hình ước lượng tư thế phổ biến) với hệ thống đo gắn marker được xem là chuẩn. Kết quả:

- Tương quan với chuẩn khá lớn ở hầu hết các khớp từ cả bốn góc, trừ vai. Vai thì tác giả kết luận không góc nào cho kết quả đạt.
- Độ lệch góc khớp trung bình tại lúc gối gập sâu nhất: camera phía trước bên trái 23,8 độ, ba góc còn lại 14,1 đến 14,9 độ.
- Camera phía sau cho phần trăm lệch thấp nhất.

Đọc con số cho đúng: góc tốt nhất vẫn lệch trung bình khoảng 14 độ. Đây là bài lunge, không phải squat với thanh đòn, nên hãy coi nó là cảnh báo chứ không phải bảng tra.

Wade và cộng sự (PLOS ONE, 2023) thử camera đơn 2D khi đi bộ, với 15 người. Khớp hông và gối ở phía xa camera có độ sai lệch gấp đôi phía gần camera. Ở mặt phẳng trước, góc hông và gối sai lệch tương đương sai số vốn có của hệ thống marker, nhưng cổ chân (giới hạn sai lệch khoảng ±12 độ) thì quá lớn để dùng thực tế.

Kết luận của mình: cùng một người, cùng một set, đặt điện thoại hai chỗ có thể ra hai kết quả khác nhau. Đặt cố định một chỗ.

![Ảnh minh họa: Người đàn ông tập lunge trước điện thoại đặt trên chân máy.](/assets/blog/app-ai-kiem-tra-tu-the-tap-gioi-han/nghien-cuu-goc-quay.webp)

## 5 giới hạn của app chấm tư thế

1. **Góc quay ảnh hưởng điểm số.** Như trên, độ lệch thay đổi theo vị trí camera. Đừng so điểm giữa hai lần nếu bạn đặt máy khác chỗ.
2. **Khớp bị che và cổ chân kém tin cậy.** Khớp xa camera sai gấp đôi khớp gần camera, và cổ chân sai nhiều nhất. Gối đổ vào trong và hông lệch khó đo bằng một camera.
3. **Không thấy lực và kiểm soát.** App không biết bạn gồng cơ bụng đúng không, hay lưng đang chịu tải thế nào.
4. **Quy tắc cố định không hợp với mọi người.** Cùng một bài squat, người cổ chân cứng, xương đùi dài, hay hông sâu sẽ có tư thế tối ưu khác nhau. Quy tắc "gối không qua mũi chân" áp cho mọi người là đơn giản hóa quá mức.
5. **Không chịu trách nhiệm khi bạn đau.** Điểm 82 không có nghĩa tư thế an toàn với cột sống của bạn.

## Dùng app thế nào cho có ích

Mình thấy cách dùng thực tế nhất là xem nó như một camera có vẽ đường. Phần tự đánh giá vẫn là của bạn.

1. Đặt điện thoại ngang tầm hông, cách khoảng 2 đến 3 m, giữ cố định bằng giá đỡ.
2. Quay cả hai góc: nghiêng bên (nhìn lưng và độ sâu) và phía trước hoặc sau (nhìn gối, hông).
3. Dùng đúng vị trí máy mỗi lần để so sánh được.
4. Xem video chậm, không chỉ nhìn điểm. Tự hỏi: lưng có tròn ở đáy không? Gót chân có nhấc khỏi sàn không? Gối có đổ vào trong khi đứng lên không?
5. Chỉ đổi một chi tiết mỗi tuần.
6. Có chỗ nghi ngờ, hoặc chuẩn bị tăng tạ nặng: nhờ người có chuyên môn xem.

![Ảnh minh họa: Người tập squat và đặt điện thoại trên giá để quay toàn thân.](/assets/blog/app-ai-kiem-tra-tu-the-tap-gioi-han/cach-quay-video.webp)

## Dùng ChatGPT nhận xét video thì sao

Một số bạn gửi ảnh chụp hoặc mô tả bằng chữ cho ChatGPT. Mình thấy nó giải thích được kỹ thuật chung khá rõ (vì sao lưng nên giữ trung tính, gối đi theo mũi chân). Nhưng một ảnh tĩnh đã mất chuyển động. Nó không nói được gì về tốc độ hay thời điểm lưng tròn. Có thể dùng prompt để hỏi cách tự kiểm tra thay vì nhờ nó chấm:

```text
Mình sắp quay video bài squat với thanh đòn để tự xem lại.
Hãy hướng dẫn mình:
1. Đặt camera ở những góc nào, cao bao nhiêu để xem được lưng, gối và độ sâu.
2. Những dấu hiệu nào nên nhìn trong video để biết tư thế có vấn đề.
3. Những dấu hiệu nào cho thấy mình nên dừng tập và nhờ người có chuyên môn xem.
Không đưa ra chẩn đoán y khoa. Nếu mình có đau, hãy nói rõ mình nên đi khám.
Nhắc mình đối chiếu lại các chỉ dẫn với nguồn uy tín hoặc người có chuyên môn.
```

Kiểu prompt này dùng AI để hướng dẫn quy trình, một việc nó làm khá tốt, thay vì để nó đưa phán quyết dựa trên ảnh mà nó chưa chắc nhìn đúng.

## Khi nào cần người xem trực tiếp

- Bạn bắt đầu các bài tạ nặng (squat thanh đòn, deadlift), và chưa từng có ai xem.
- Đang có đau lưng, đau gối, đau vai.
- Điểm app thay đổi thất thường khi bạn thấy tư thế không đổi.
- Bạn đã đứng yên ở một mức tạ lâu và nghi ngờ có lỗi kỹ thuật.

Ngoài ra, lịch tập tổng thể bạn có thể xem ở [công cụ lịch tập](/cong-cu/giao-an/). Bài so sánh giữa AI và PT nằm ở [ChatGPT có thay được PT không](/blog/chatgpt-vs-pt-khac-nhau-o-dau/).

Nếu bạn muốn có người xem kỹ thuật và điều chỉnh lịch tập theo mình, bạn có thể [xem bảng giá PT 1-1](/bang-gia/).

## Câu hỏi thường gặp

### App chấm tư thế có an toàn khi tập nặng không?

Nó không thay thế người xem. Điểm số có thể làm bạn tin rằng tư thế ổn trong khi cột sống chịu tải khác. Nếu bạn tăng tạ nặng, hãy nhờ người có chuyên môn xem trực tiếp.

### Quay video từ góc nào là tốt nhất?

Không có góc duy nhất. Quay nghiêng bên để xem lưng và độ sâu, quay phía trước hoặc sau để xem gối và hông. Nghiên cứu 2025 thấy góc đặt camera làm độ lệch thay đổi, nên hãy giữ cùng vị trí giữa các lần quay.

### AI sau này có chấm chuẩn như PT không?

Chưa. Nghiên cứu hiện có chỉ cho thấy sai số còn lớn với camera đơn, và mình không có bằng chứng nào cho thấy app điện thoại thay được người nhìn trực tiếp. Công nghệ sẽ tiến, nhưng đừng đặt cược lưng của bạn vào lời hứa.

Bài viết không thay thế tư vấn y tế. Nếu bạn muốn mình xem video tập của bạn, nhắn Zalo cho mình.

## Nguồn tham khảo

- Baldinger M, Reimer LM, Senner V. Influence of the Camera Viewing Angle on OpenPose Validity in Motion Analysis. Sensors, 2025;25(3):799: [mdpi.com/1424-8220/25/3/799](https://mdpi.com/1424-8220/25/3/799)
- Wade L, Needham L, Evans M, McGuigan P, Colyer S, Cosker D, Bilzon J. Examination of 2D frontal and sagittal markerless motion capture: Implications for markerless applications. PLOS ONE, 2023: [ncbi.nlm.nih.gov/pmc/articles/PMC10635560](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10635560/)
