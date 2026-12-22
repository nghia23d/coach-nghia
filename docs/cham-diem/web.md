# Chấm điểm toàn web Nghĩa PT

Dùng khi sửa giao diện hoặc nội dung lớn. Mục tiêu **≥ 9,5**. Người chấm không được biết mục tiêu, không được biết điểm vòng trước.

## Cách chấm
1. `npm run build && npm run kiem-tra && npm run seo` phải sạch.
2. Chụp mọi loại trang ở 1440 và 390, bản đầu trang và bản cuộn hết. Đo: tràn ngang, lỗi console, axe (WCAG 2.1 AA), CLS, KB tải lần đầu, vùng chạm, cỡ chữ.
3. Tự soát bằng bảng dưới, sửa hết lỗi trần điểm, rồi mới đưa người chấm độc lập.
4. Mỗi điểm trừ phải chỉ ra được: trang nào, chỗ nào, vì sao, sửa thế nào. Không chỉ ra được thì không được trừ. Không nêu được bằng chứng cụ thể thì cũng không được cho trên 9.

## Chín tiêu chí

| # | Tiêu chí | Trọng số | 7 điểm | 9 điểm | 9,5 điểm trở lên |
|---|---|---|---|---|---|
| 1 | Ấn tượng 5 giây | 15% | Hiểu là web PT | Hiểu ngay: cho ai, ở đâu, khác gì, bấm gì tiếp | Thêm một hình ảnh chỉ web này có, kể lại được cho người khác |
| 2 | Màu | 12% | Không chói, đọc được | Mỗi màu một nghĩa cố định, có mảng chính, mảng phụ; ảnh cùng tông với web | Ảnh không bị ám màu, đổi trang vẫn nhận ra cùng một web |
| 3 | Chữ và bố cục | 12% | Thẳng hàng, không vỡ | Thang cỡ chữ rõ, nhịp khoảng cách đều, mỗi mục có một ý | Các mục có bố cục khác nhau vì nội dung khác nhau, không phải toàn lưới thẻ bo góc |
| 4 | Điểm nhấn (wow) | 8% | Có hiệu ứng | Đúng một điểm nhấn, gắn với chuyện của Nghĩa | Bỏ điểm nhấn đi thì web mất chất; tối đa một chuyển động tự chạy mỗi trang |
| 5 | Nội dung | 13% | Đủ ý, đúng chính tả | Câu ngắn, dứt khoát, xưng "mình – bạn", không câu nào thừa | Đọc lướt tiêu đề là nắm hết; không câu nào đem sang web PT khác dùng được |
| 6 | Niềm tin và trung thực | 12% | Có giá, có liên hệ | Mọi thứ minh họa đều ghi rõ, số liệu có nguồn mở được, cam kết ghi rõ điều kiện | Không có gì khiến người khó tính nghĩ là dàn dựng |
| 7 | Dẫn tới hành động | 10% | Có nút Zalo | Mỗi trang một nút chính, từ trang nào cũng tới Zalo hoặc giáo án trong 1 lần bấm | Người đang phân vân luôn có bước nhỏ hơn để chọn |
| 8 | Điện thoại | 8% | Không tràn ngang | Vùng chạm ≥ 44px, chữ ≥ 13px, nút chính nằm trong màn hình đầu | Bố cục nghĩ riêng cho điện thoại, không phải bản thu nhỏ |
| 9 | Kỹ thuật | 10% | Không lỗi console | axe 0 lỗi, CLS < 0,05, tải lần đầu < 900 KB (trang 3D < 2,6 MB) | Dùng được bằng bàn phím, tắt chuyển động vẫn đủ nội dung |

## Trần điểm (dính một lỗi là cả web không vượt trần, dù mục khác cao)

| Lỗi | Trần |
|---|---|
| Một mục bị vỡ bố cục, mất kiểu, chữ đè chữ | 6,0 |
| Bịa đánh giá, kết quả, chứng chỉ, hoặc minh họa mà không ghi | 5,0 |
| Người minh họa được đặt tên, tuổi, nghề và trình bày như học viên thật | 7,0 |
| Ảnh sai màu tự nhiên (rau xanh dương, da ám màu) ở chỗ dễ thấy | 7,5 |
| Nút chính không bấm được hoặc dẫn sai | 5,0 |
| Tràn ngang trên điện thoại, chữ không đọc được | 7,0 |
| Còn lỗi axe mức serious trở lên | 8,5 |
| Từ hai chuyển động tự chạy cùng lúc trên một màn hình | 8,5 |

## Kết quả

Mỗi vòng hai người chấm độc lập, chưa từng thấy web, không biết mục tiêu và điểm cũ. Điểm là trung bình có trọng số, sau đó mới áp trần.

| Vòng (22/12/2026) | Người A | Người B | Trần dính |
|---|---|---|---|
| 1, sau khi làm lại giao diện | 7,99 | 7,9 | 5,0 (ảnh minh họa ở mục gói tập chưa ghi nhãn) |
| 2 | 8,48 | 8,25 | không |
| 3 | 8,69 | 8,65 | không |

Điểm từng tiêu chí ở vòng 3 (A / B): ấn tượng 9,2 / 9,2 · màu 8,5 / 8,8 · chữ và bố cục 8,6 / 8,4 · điểm nhấn 8,7 / 8,9 · nội dung 8,6 / 8,2 · niềm tin 7,8 / 7,6 · hành động 8,7 / 8,9 · điện thoại 8,8 / 8,7 · kỹ thuật 9,3 / 9,3.

Sau vòng 3 có sửa thêm (chưa chấm lại): trang quyền riêng tư viết đúng cách form đang chạy, nguồn Fisher đổi sang bản đã bình duyệt, giá online thống nhất, nhãn lỗi ở mục cuộn biến mất dần, giãn khoảng cách trang giá.

### Trang công cụ 3D: bản mới so với bản cũ (23/12/2026)

Chấm mù: mỗi người nhận ảnh máy tính và điện thoại của hai bản, đặt tên A và B, không biết bản nào mới. Bản mới: nhân vật hoạt hình có tóc, quần áo, số đo theo ANSUR II; nền xanh đêm, chữ Inter và Noto Serif Display.

| Người chấm | Bản mới | Bản cũ |
|---|---|---|
| 1 | 8 | 6 |
| 2 | 7,5 | 6 |
| 3, sau khi sửa bố cục | 7,5 | 6 |
| 4, sau khi sửa bố cục | 7 | 5 |

Đã sửa sau lượt cuối, chưa chấm lại: nhãn số đo trên điện thoại xếp sát chỗ đo, dòng "Ăn … kcal/ngày" khi giữ dáng, số mặc định trong form sáng hơn.

Còn bị chê:
- Người nam 176 cm, 78 kg, 11% mỡ trông mảnh. Vòng đo đã khớp nhóm người có cơ trong ANSUR II (lệch dưới 1 cm); thử cho đầu nhỏ lại 5% thì không khác rõ nên giữ nguyên.
- Mọi dáng dùng chung một khuôn mặt. Người béo phì có bụng căng tròn, cổ và cổ chân nhỏ.
- Ảnh đội hình ở trang Công cụ chưa ghi tên từng dáng.

**Chủ web chấm bản này 3/10** (23/12/2026, 3 giờ sáng): dáng méo, lỏng lẻo như tờ giấy, mặt dị. Bốn người chấm ở trên cho 7–8 là quá dễ, vì chỉ xem ảnh chụp đứng yên từ phía trước.

Làm lại ngay trong đêm:
- Bỏ đầu hoạt hình ghép vào thân thật, trả về người mẫu gốc của Blender Studio, không sửa mặt.
- Dáng đứng thẳng, hai bên cân nhau, chân duỗi. Bản trước hông nghiêng, gối chùng, bàn tay xoè.
- Bỏ quần áo, giày, tóc làm bằng lưới riêng. Đồ lót, tóc, mày, môi tô thẳng trên da nên dáng nào cũng ôm khít. Tóc có độ dày, nữ búi cao.
- Đèn chính mạnh hơn, bóng rõ khối; bàn tay thả lỏng.

Chấm mù lại, mỗi lượt một người chấm lạ, bảy khung chụp từ web (trước, ngang, sau, 95, 110, 60, 50 kg), không nói bản nào mới:

| Lượt | Bản đang chạy | Bản làm lại đầu tiên | Bản hoạt hình (chủ web cho 3) |
|---|---|---|---|
| 1 | | 4 | 5,5 |
| 2, sau khi sửa tóc, người gầy | 6 | 5,5 | 5 |
| 3, sau khi sửa mặt, da, nét cơ | 6 | 5 | 4,5 |

Lượt 1 chê đúng ba chỗ, đã sửa: tóc nam như mũ bơi (giờ có mái vuốt, có lọn), người 50 kg nổi cục dưới ngực (thêm hai vòng phụ dưới ngực và trên hông, cạp quần lệch 4 cm còn 0,7 cm), mắt trợn. Sau lượt 3 đổi cạp quần sang màu sáng vì cạp xanh đen chìm vào nền, chưa chấm lại.

Còn bị chê: mặt vẫn hơi đơ, bàn tay to (đo ra lớn hơn người thật khoảng 3%), người 95–110 kg béo ở bụng nhiều hơn ở chân. Chỗ cuối giữ nguyên vì vòng đùi, bắp chân lấy theo số đo người thật (ANSUR II).

Lần sau chấm nhân vật 3D: xem cả mặt bên, sau lưng, lúc xoay và lúc kéo cân nặng.

### Còn thiếu để lên 9 trở lên (chỉ chủ web bổ sung được)
- Ảnh chụp thật của Nghĩa, chứng chỉ, làm PT từ khi nào, tên phòng gym hay tập.
- Số đo trước/sau thật của Nghĩa hoặc một học viên đồng ý đăng.
- Buổi đầu miễn phí hay tính tiền.
- Ngưỡng của cam kết 3 tháng (tập tối thiểu bao nhiêu buổi, thay đổi bao nhiêu thì tính là đạt), hoàn tiền, bảo lưu.
- Địa chỉ Google Sheet (`sheetEndpoint`) để form gửi thẳng, khách khỏi phải dán.
