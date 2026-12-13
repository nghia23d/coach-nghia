---
title: "Prompt ChatGPT lên thực đơn món Việt: mẫu và cách kiểm"
description: "Mẫu prompt tiếng Việt để ChatGPT lên thực đơn cơm nhà, cơm tấm, phở có kèm calo ước lượng, và cách tự kiểm tra con số AI đưa ra trước khi ăn theo."
category: ai-tap-luyen
date: 2026-11-18
updated: 2026-12-13
cover: /assets/blog/prompt-chatgpt-thuc-don-mon-viet/cover.webp
coverAlt: "Mâm cơm Việt có cá kho, rau luộc và canh cạnh điện thoại mở khung chat"
featured: false
---
ChatGPT lên thực đơn món Việt được, nếu bạn nói rõ nguồn mua, ngân sách, món hay ăn và buộc nó ghi calo theo khoảng. Con số calo và đạm của nó chỉ là ước lượng. Kiểm lại bằng nhãn hoặc bảng thành phần trước khi tin.

Bạn muốn ăn đủ đạm mà vẫn giữ được cơm nhà, nhưng ChatGPT cứ đề xuất yến mạch, ức gà áp chảo và salad kiểu Tây. Hoặc tệ hơn, nó đưa một thực đơn 1.500 kcal đẹp như tranh mà bạn nhìn vào thì không biết mua gì ở chợ gần nhà. Mình từng thấy rất nhiều người bỏ cuộc ở đúng chỗ này.

> **Tóm nhanh:**
> - Nói rõ: món hay ăn, ăn ở đâu (cơm nhà, quán, canteen), ngân sách, mục tiêu đạm mỗi ngày.
> - Bắt AI ghi calo theo khoảng (ví dụ 600 đến 750 kcal), không ghi một số tròn trịa.
> - Cộng lại tổng ngày rồi so với nhu cầu của bạn ở [công cụ TDEE](/cong-cu/tdee/). Lệch nhiều thì yêu cầu soạn lại.

## Đặt mục tiêu trước khi hỏi AI

Một ví dụ số cụ thể giúp bạn biết cần yêu cầu gì. Người 65 kg, tập sức mạnh đều. Hội Dinh dưỡng Thể thao Quốc tế (ISSN, Jäger và cộng sự, 2017) nêu mức đạm 1,4 đến 2,0 g/kg mỗi ngày là hợp lý cho người tập luyện. Với 65 kg, đó là khoảng 91 đến 130 g đạm mỗi ngày. Bạn không cần chạm mức cao nhất, cứ chọn một con số trong khoảng và đưa vào prompt.

Nhu cầu năng lượng thì phụ thuộc cân nặng, chiều cao, tuổi, mức vận động. Hãy tính trước bằng [công cụ TDEE](/cong-cu/tdee/), rồi đưa vào prompt một con số mục tiêu (ví dụ thấp hơn TDEE khoảng 10 đến 15% nếu muốn giảm mỡ từ từ). Đừng để AI tự đoán, vì nó sẽ lấy một con số phổ biến như 1.500 hay 2.000 kcal mà không liên quan gì đến bạn.

## Mẫu prompt 1: thực đơn 1 ngày cơm nhà

```text
Bạn là chuyên gia dinh dưỡng quen với ẩm thực Việt Nam.
Hãy lập thực đơn 1 ngày cho mình.

Hồ sơ: [nam/nữ], [tuổi] tuổi, [cân nặng] kg, tập tạ [3] buổi mỗi tuần.
Mục tiêu năng lượng: khoảng [1.900] kcal.
Mục tiêu đạm: khoảng [110] g.
Nơi ăn: sáng mua ngoài, trưa ăn cơm văn phòng hoặc cơm tấm, tối nấu ở nhà.
Ngân sách: khoảng [120.000] đồng mỗi ngày.
Không ăn: [hải sản / không có].
Món mình thích: [cá kho, đậu hũ sốt cà, canh chua, trứng].

Yêu cầu:
1. Chỉ dùng món phổ biến ở TP.HCM, mua được ở chợ hoặc siêu thị gần nhà.
2. Mỗi món ghi khẩu phần theo cách dễ đo (chén cơm, miếng, quả trứng) và khoảng calo, khoảng đạm.
3. Calo ghi theo khoảng (ví dụ 600 đến 750), không ghi số tròn chắc nịch.
4. Cuối ngày cộng tổng calo và đạm, nói rõ sai số có thể.
5. Đánh dấu món nào bạn ít chắc về số liệu để mình tự kiểm tra.
6. Không thay tư vấn y tế. Nếu mình có bệnh nền hoặc đang dùng thuốc, nhắc mình hỏi bác sĩ hoặc chuyên gia dinh dưỡng trước.
```

Dòng số 3 và số 5 là phần chống bịa. Mô hình ngôn ngữ thường đưa một con số rất cụ thể cho cả món mà nó chưa từng đo. Bạn buộc nó thú nhận mức không chắc.

## Mẫu prompt 2: thực đơn tuần và danh sách đi chợ

```text
Dựa trên thực đơn 1 ngày ở trên, hãy lập thực đơn 5 ngày đi làm.
Cho mình thêm:
1. Mỗi bữa không quá 30 phút nấu, nấu theo mẻ cuối tuần được.
2. Danh sách đi chợ gộp theo nhóm (đạm, rau, tinh bột, gia vị) kèm số lượng cho 5 ngày.
3. Món nào bảo quản được 3 ngày trong tủ lạnh.
4. Một phương án khi mình phải ăn ngoài 2 bữa, theo kiểu chọn món ở quán cơm bình dân.
Không lặp lại cùng một món đạm quá 2 lần trong 5 ngày.
```

Ở đây AI làm đúng sở trường: sắp xếp, gộp danh sách, đổi món. Bạn tiết kiệm thời gian nhiều nhất ở khâu này, ít rủi ro hơn khâu tính dinh dưỡng.

## Mẫu prompt 3: chọn món khi ăn ngoài

```text
Mình hay ăn ở quán cơm tấm, quán phở, bún bò và cơm gà.
Mục tiêu: ăn đủ đạm, không lố calo. Mình khoảng [65] kg.

Với từng loại quán, hãy đề xuất cách gọi món và khẩu phần hợp lý.
Ghi calo và đạm ước lượng theo khoảng, và nêu rõ phần nào phụ thuộc vào quán nấu thế nào (nước sốt, dầu, nước lèo).
Nói rõ chỗ nào mình nên chủ động bớt (nước béo, cơm, đường).
Đây chỉ là ước lượng để mình tham khảo, mình sẽ tự kiểm tra lại con số.
```

Khoảng calo cho món ngoài rất rộng. Cơm tấm sườn khoảng 600 đến 750 kcal tùy phần cơm và mỡ hành, tô phở bò khoảng 400 đến 550 kcal tùy tô lớn nhỏ. Đây là ước lượng, quán nào cũng có thể lệch. Dùng làm điểm tựa, đừng coi là số đo.

![Ảnh minh họa: Đĩa cơm tấm sườn và tô phở bò trên bàn quán ăn.](/assets/blog/prompt-chatgpt-thuc-don-mon-viet/calo-mon-viet.webp)

## Vì sao phải kiểm lại con số của AI

Có nghiên cứu về chính chuyện này. O'Hara và cộng sự (Nutrients, 2025) cho ChatGPT-4 ước lượng dinh dưỡng từ 114 ảnh bữa ăn rồi so với giá trị đã biết. Mô hình nhận diện món đúng 93%, nhưng kém ở khối lượng khẩu phần vừa và lớn, chênh hơn 10% ở 13 trong 16 chất dinh dưỡng, và ước lượng thấp 11 chất. Nghiên cứu dùng ảnh chứ không dùng chữ, nhưng bài học chung rõ ràng: mô hình giỏi nhận ra món, yếu ở lượng. Lượng quyết định calo.

Với món Việt thì khó hơn nữa, vì dữ liệu huấn luyện của mô hình ngôn ngữ thiên về món phương Tây, và cùng một tên món như "cá kho" có thể khác nhau nhiều giữa nhà này nhà kia. Đó là suy luận của mình dựa trên cách mô hình học, không phải kết quả nghiên cứu riêng về món Việt. Coi nó là ý kiến, đừng coi là kết luận.

## Cách kiểm trong 5 phút

1. Cộng đạm từ các món chính. Nếu tổng đạm AI ghi cao hơn nhiều so với tổng bạn tự ước (ví dụ mỗi bữa chỉ có một miếng cá và một quả trứng nhưng ghi 60 g đạm) thì nghi ngờ.
2. Đối chiếu một vài món với nhãn dinh dưỡng trên bao bì hoặc bảng thành phần của Viện Dinh dưỡng Quốc gia.
3. Cân thử khẩu phần 3 ngày bằng cân bếp. Sau đó bạn biết "một chén cơm" của mình nặng bao nhiêu.
4. Theo dõi cân nặng trung bình tuần (xem bài về [theo dõi tiến độ bằng bảng tính và AI](/blog/theo-doi-tien-do-tap-bang-bang-tinh-va-ai/)). Cân nặng không đổi hoặc đổi ngược hướng thì chỉnh khẩu phần, không đổ lỗi cho ý chí.

![Ảnh minh họa: Người cân khẩu phần cơm cạnh bữa ăn có cá và rau.](/assets/blog/prompt-chatgpt-thuc-don-mon-viet/kiem-tra-thuc-don.webp)

## Chỗ cần hỏi chuyên gia

Nếu bạn có tiểu đường, bệnh thận, gút, dị ứng thực phẩm, đang mang thai hoặc cho con bú, đang dùng thuốc, hãy hỏi bác sĩ hoặc chuyên gia dinh dưỡng được cấp phép. Đừng nhờ prompt thay cho họ. Thực đơn quá thấp calo (nhiều AI vẫn đưa ra dưới 1.200 kcal cho mọi người) cũng không phù hợp với số đông, đặc biệt nếu bạn đang tập tạ.

## Câu hỏi thường gặp

### ChatGPT tính calo món Việt có chính xác không?

Nó cho con số tham khảo, hay lệch vì khẩu phần và cách nấu khác nhau. Bắt nó ghi khoảng thay vì số tròn, rồi kiểm lại món bạn ăn nhiều nhất bằng nhãn hoặc cân thử.

### Nên ăn bao nhiêu đạm một ngày?

Theo ISSN 2017, người tập luyện thường dùng 1,4 đến 2,0 g/kg mỗi ngày. Người có bệnh thận cần hỏi bác sĩ trước khi tăng đạm.

### Có cần cân đo thức ăn mãi không?

Không. Cân khoảng 3 đến 7 ngày để hiểu khẩu phần quen thuộc là đủ cho nhiều người. Sau đó dựa vào mắt và theo dõi cân nặng.

Bài viết không thay thế tư vấn y tế hay dinh dưỡng cá nhân. Nếu bạn muốn mình xem lại thực đơn và lịch tập đi cùng nhau, nhắn Zalo cho mình.

## Nguồn tham khảo

- Jäger R, Kerksick CM, Campbell BI và cộng sự. ISSN Position Stand: protein and exercise. Journal of the ISSN, 2017: [jissn.biomedcentral.com/articles/10.1186/s12970-017-0177-8](https://jissn.biomedcentral.com/articles/10.1186/s12970-017-0177-8)
- O'Hara C, Kent G, Flynn AC, Gibney ER, Timon CM. An Evaluation of ChatGPT for Nutrient Content Estimation from Meal Photographs. Nutrients, 2025: [pmc.ncbi.nlm.nih.gov/articles/PMC11858203](https://pmc.ncbi.nlm.nih.gov/articles/PMC11858203/)
