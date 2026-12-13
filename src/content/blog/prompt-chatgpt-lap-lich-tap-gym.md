---
title: "Prompt ChatGPT lập lịch tập gym: mẫu copy dùng ngay"
description: "3 mẫu prompt tiếng Việt để ChatGPT soạn, chỉnh và phản biện lịch tập gym cho người đi làm, kèm 6 điểm cần tự kiểm tra trước khi tập theo bản AI viết."
category: ai-tap-luyen
date: 2026-11-15
updated: 2026-12-13
cover: /assets/blog/prompt-chatgpt-lap-lich-tap-gym/cover.webp
coverAlt: "Laptop mở khung chat đặt cạnh sổ tay ghi lịch tập và quả tạ tay"
featured: false
---
Prompt tốt có 5 phần (hồ sơ, mục tiêu, thời gian thật, thiết bị, giới hạn), và bạn phải tự kiểm tra bản AI trả về. Dưới đây là 3 mẫu prompt tiếng Việt, dán vào là dùng.

Bạn gõ "lên lịch tập gym cho tôi" và nhận về một bảng trông rất chuyên nghiệp: 5 buổi một tuần, mỗi buổi 8 bài. Tập thử hai tuần thì lưng mỏi, buổi thứ tư không còn sức, buổi thứ năm bạn ngủ quên. ChatGPT không hẳn làm sai. Nó chỉ chưa biết bạn là ai, nên đưa ra mẫu phổ biến nhất.

> **Tóm nhanh:**
> - Prompt càng nêu rõ thời gian, thiết bị, đau cũ thì lịch càng sát. Prompt chung chung cho lịch chung chung.
> - Luôn yêu cầu AI giải thích lý do chọn bài và nêu rõ mức tạ khởi đầu thận trọng.
> - Tự kiểm tra 6 điểm ở cuối bài trước khi tập. Có đau nhói, tê, bệnh nền thì hỏi bác sĩ.

## Vì sao viết prompt giống viết yêu cầu cho lập trình viên

Hồi còn làm phần mềm, mình học được một điều: yêu cầu mơ hồ thì ra sản phẩm sai, dù người làm giỏi cỡ nào. Mô hình ngôn ngữ cũng vậy. Nó không hỏi lại bạn như đồng nghiệp, nó đoán rồi đưa mẫu phổ biến nhất. Mẫu phổ biến của "tăng cơ" thường là lịch 4 đến 6 buổi, quá sức với người ngồi bàn cả ngày.

Nghiên cứu cũng cho thấy chỗ yếu này. Zaleski và cộng sự (JMIR Medical Education, 2024) cho ChatGPT bản đầu năm 2023 soạn khuyến nghị tập cho 26 nhóm đối tượng, rồi chấm theo hướng dẫn của ACSM. Phần nó viết đúng khoảng 91%, nhưng chỉ đầy đủ khoảng 41%. Lỗi sai hay gặp nhất là thiếu lời nhắc khám sàng lọc trước khi tập. Bạn có thể bù phần đó ngay trong prompt, và mẫu 1 bên dưới đã làm vậy.

## Khung 5 phần cho mọi prompt lịch tập

| Phần | Cần nêu | Ví dụ |
|---|---|---|
| Hồ sơ | Tuổi, giới, cao, nặng | Nam, 32 tuổi, 170 cm, 70 kg |
| Mục tiêu | Một mục tiêu chính | Tăng cơ nhẹ, giảm mỡ bụng |
| Thời gian thật | Số buổi, phút mỗi buổi | 3 buổi, 50 phút |
| Thiết bị | Nơi tập, dụng cụ có | Phòng gym có đủ máy và tạ đơn |
| Giới hạn | Đau, chấn thương, bài muốn tránh | Đau thắt lưng nhẹ khi ngồi lâu |

![Ảnh minh họa: Người lên kế hoạch tập gym bên máy tính và sổ tay](/assets/blog/prompt-chatgpt-lap-lich-tap-gym/khung-5-phan.webp)

## Mẫu 1: lịch full body 3 buổi cho người mới

Dán nguyên khối này vào ChatGPT, thay phần trong ngoặc vuông bằng thông tin của bạn.

```text
Bạn là huấn luyện viên thể hình có kinh nghiệm làm việc với người đi làm văn phòng.
Hãy lập lịch tập 4 tuần cho mình.

Hồ sơ: [nam/nữ], [tuổi] tuổi, [chiều cao] cm, [cân nặng] kg.
Kinh nghiệm: [chưa tập bao giờ / tập đều dưới 3 tháng / đã tập trên 1 năm].
Mục tiêu chính: [tăng cơ / giảm mỡ / khỏe hơn].
Thời gian: [3] buổi mỗi tuần, mỗi buổi tối đa [50] phút gồm khởi động.
Dụng cụ: [phòng gym đủ máy / chỉ tạ đơn tại nhà].
Giới hạn: [đau lưng dưới nhẹ khi ngồi lâu / không có].

Yêu cầu:
1. Dùng lịch full body, mỗi bài ghi số hiệp, số lần, thời gian nghỉ.
2. Mức tạ ghi theo cảm giác (còn dư 2 đến 3 lần), không ghi số kg cụ thể.
3. Giải thích ngắn vì sao chọn từng bài.
4. Nêu rõ cách tăng tạ từ tuần 1 đến tuần 4 theo hướng thận trọng.
5. Nếu thông tin của mình chưa đủ để an toàn, hãy hỏi lại mình trước khi lập lịch.
6. Cuối cùng liệt kê dấu hiệu mình nên dừng tập và đi khám.
7. Không chẩn đoán y khoa. Nhắc mình tự đối chiếu lại lịch với nguồn uy tín trước khi tập.
```

Dòng số 5 quan trọng. Nó buộc mô hình hỏi lại thay vì đoán. Dòng số 2 tránh việc AI bịa ra con số kg nghe có vẻ chắc chắn.

## Mẫu 2: chỉnh lịch khi bạn bận hoặc đau

Sau 1 đến 2 tuần, bạn quay lại cùng cuộc hội thoại và dán nhật ký thật.

```text
Đây là nhật ký tập 2 tuần vừa rồi của mình:

Tuần 1: Buổi 1 (squat 3x8 với tạ đơn 10 kg, còn dư 3 lần), Buổi 2 (bỏ vì họp), Buổi 3 (squat 3x8, hơi mỏi lưng dưới).
Tuần 2: Buổi 1 (squat 3x10 với 10 kg, dư 2 lần), Buổi 2 (làm đủ), Buổi 3 (bỏ vì ngủ ít).

Hãy giúp mình:
1. Nhận xét nhịp tập của mình, nói thẳng chỗ nào chưa ổn.
2. Chỉnh lịch tuần 3 và 4 theo hướng giảm áp lực, vì mình hay bỏ buổi 2 và 3.
3. Nếu bài nào có thể gây mỏi lưng dưới, đề xuất bài thay thế và nói lý do.
4. Chỉ rõ chỗ nào mình nên hỏi PT hoặc bác sĩ thay vì tin vào bản chat này.
Không chẩn đoán nguyên nhân mỏi lưng, chỉ gợi ý điều chỉnh bài tập. Nếu mình đau nhói hoặc tê, hãy bảo mình đi khám.
```

Đây là vòng lặp quen thuộc của dân lập trình: chạy, đo, sửa. Bước đo là nhật ký của bạn, nên nó đáng giá hơn bản lịch ban đầu.

## Mẫu 3: nhờ AI soi lỗi bản lịch có sẵn

Nếu bạn đã có lịch từ app hoặc từ bạn bè, đừng nhờ AI viết lại. Nhờ nó phản biện.

```text
Hãy đóng vai người đánh giá phản biện. Dưới đây là lịch tập của mình:

[dán lịch ở đây]

Hồ sơ: [thông tin của bạn].

Hãy chỉ ra:
1. Nhóm cơ nào tập quá nhiều hoặc quá ít trong tuần.
2. Có ngày nào hai buổi nặng cho cùng một vùng liền nhau không.
3. Số hiệp mỗi nhóm cơ mỗi tuần là bao nhiêu (tính ra con số).
4. Điều gì trong lịch này bạn không chắc, để mình kiểm chứng.
Không viết lại lịch, chỉ nhận xét. Ghi rõ phép tính để mình kiểm tra lại. Không chẩn đoán y khoa.
```

Cách này an toàn hơn vì bạn dùng AI làm máy soi, không để nó làm tác giả.

## 6 điểm tự kiểm tra bản lịch AI soạn

Đây là phần nhiều người bỏ qua. Mình dùng danh sách này như checklist review:

1. **Số buổi có khớp thực tế của bạn không?** Nếu bạn chỉ rảnh 3 buổi mà bản AI ra 5, đừng cắt bớt bừa, hãy yêu cầu soạn lại.
2. **Số ngày tập sức mạnh có hợp trình độ của bạn không?** ACSM (2009) khuyến nghị 2 đến 3 ngày mỗi tuần cho người mới, 3 đến 4 ngày cho mức trung bình. WHO (2020) tối thiểu 2 ngày mỗi tuần cho các nhóm cơ chính. Lịch 5 đến 6 buổi cho người mới là dấu hiệu cần soạn lại.
3. **Có ít nhất một ngày nghỉ xen giữa các buổi nặng không?**
4. **Mức tạ khởi đầu có thận trọng không?** Mới tập thì nên còn dư vài lần ở cuối mỗi hiệp.
5. **Có bài nào xung đột với chỗ đau của bạn không?** Ví dụ đau thắt lưng mà lịch xếp deadlift nặng ngay tuần đầu.
6. **Mức tăng tạ mỗi tuần có đột ngột không?** ACSM (2009) gợi ý tăng khoảng 2 đến 10% khi bạn làm được thêm 1 đến 2 lần so với mục tiêu. Tăng nhỏ, đều, và cho phép lùi lại.

![Ảnh minh họa: Người tập xem kế hoạch trên máy tính cạnh tạ tay](/assets/blog/prompt-chatgpt-lap-lich-tap-gym/kiem-tra-lich.webp)

Bạn cũng có thể đối chiếu với [công cụ lịch tập](/cong-cu/giao-an/) trên trang này để xem khung chuẩn, rồi dùng [công cụ TDEE](/cong-cu/tdee/) nếu muốn biết nhu cầu năng lượng. Để hiểu AI hơn kém người thế nào, đọc thêm bài [ChatGPT có thay được PT không](/blog/chatgpt-vs-pt-khac-nhau-o-dau/).

## Những chỗ AI vẫn có thể sai dù prompt rất tốt

- Nó có thể gọi sai tên bài hoặc mô tả kỹ thuật chưa chuẩn. Hãy tra lại tên bài và xem video hướng dẫn từ nguồn uy tín.
- Nó có thể tự tin nói rằng một bài "an toàn cho lưng" trong khi điều đó phụ thuộc vào kỹ thuật của bạn.
- Nó không nhớ buổi trước nếu bạn mở cuộc trò chuyện mới. Lưu nhật ký ở bảng tính của bạn, đừng dựa vào lịch sử chat.
- Tổng quan hệ thống trên JMIR (2026) gom 11 nghiên cứu về chương trình tập trị liệu do mô hình ngôn ngữ soạn, đánh giá độ chắc chắn của bằng chứng ở mức rất thấp. Đó là nhóm người có bệnh, nhưng thông điệp áp dụng được: chưa đủ cơ sở để tin mù quáng.

Nếu bạn muốn có người xem kỹ thuật và điều chỉnh lịch tập theo mình, bạn có thể [xem bảng giá PT 1-1](/bang-gia/).

## Câu hỏi thường gặp

### Có nên cho ChatGPT biết tuổi và cân nặng thật không?

Cần ở mức đủ để lịch phù hợp: tuổi, chiều cao, cân nặng, đau cũ. Không cần tên, địa chỉ, số điện thoại hay ảnh hồ sơ bệnh án. Chi tiết ở bài [dữ liệu sức khỏe trong app AI](/blog/du-lieu-suc-khoe-trong-app-ai-quyen-rieng-tu/).

### Lịch AI soạn dùng được trong bao lâu?

Coi nó là bản chạy thử 4 tuần. Sau đó đo lại bằng nhật ký tập rồi chỉnh. Lịch nào cũng cần điều chỉnh theo phản ứng thực tế của cơ thể bạn.

### Tôi có bệnh nền thì sao?

Hỏi bác sĩ trước, nhất là với tim mạch, huyết áp, tiểu đường, thoát vị đĩa đệm, thai kỳ. Đừng dùng prompt để "xin phép" thay cho bác sĩ.

Bài viết không thay thế tư vấn y tế. Nếu muốn mình xem lại bản lịch AI vừa soạn cho bạn, nhắn Zalo cho mình.

## Nguồn tham khảo

- Zaleski AL, Berkowsky R, Craig KJT, Pescatello LS. Comprehensiveness, Accuracy, and Readability of Exercise Recommendations Provided by an AI-Based Chatbot. JMIR Medical Education, 2024: [mededu.jmir.org/2024/1/e51308](https://mededu.jmir.org/2024/1/e51308)
- Macías-Toronjo I và cộng sự. Accuracy and Safety of Therapeutic Exercise Recommendations and Programs Provided by Large Language Models: Systematic Review. JMIR, 2026: [jmir.org/2026/1/e107244](https://www.jmir.org/2026/1/e107244)
- ACSM. Position Stand: Progression Models in Resistance Training for Healthy Adults. Med Sci Sports Exerc, 2009: [pubmed.ncbi.nlm.nih.gov/19204579](https://pubmed.ncbi.nlm.nih.gov/19204579/)
- WHO. Hướng dẫn về hoạt động thể lực và hành vi tĩnh tại, 2020: [who.int/publications/i/item/9789240015128](https://www.who.int/publications/i/item/9789240015128)
