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

**24/12/2026, sau khi hạ độ chói khoảng 8%.** Ba người chấm lạ mỗi vòng, xem ảnh chụp 1440 và 390 px cùng bảng số đo, không biết mục tiêu.

| Vòng | Ba phiếu | Trần dính |
|---|---|---|
| 1 | 8,52 · 8,20 · 8,26 | 6,0 (một nhãn đè lên hình, đã sửa) |
| 2 | 8,79 · 8,12 · 8,26 | không |
| 3 | 8,71 · 8,55 · 8,29 | không |
| 4 | 8,78 · 8,26 · 8,44 | không |
| 5 | 8,93 · 8,35 · 8,48 | không |
| 6 | 8,86 · 8,49 · 8,54 | không |
| 7 | 8,74 · 8,11 · 8,21, tính trần còn 7,5 cả ba | da người ngả tím ở ảnh động tác |
| 8 | 8,77 · 8,62 · 8,28, không ai tính trần | đồng hồ đầu trang tách hai góc, trang chủ dài 15 màn trên điện thoại, form phải tự dán |
| 9 | 8,91 · 8,72 · 8,75, không ai tính trần | cả ba: đồng hồ đầu trang to gấp ba tiêu đề; giữa trang một màu tối; buổi đầu có tốn tiền không; ảnh động tác và bìa blog lạc tông |
| 10 | 6 · 6 · 6 vì dính trần (trước khi áp trần: 8,48 · 8,27 · 8,04) | cả ba: logo đè lên tiêu đề bài nổi bật trang Blog, lỗi do lần sửa sau vòng 9; nhãn "Hình minh họa" bị đầu nhân vật che ở trang Công cụ trên điện thoại; mốc "Năm 3" và "Năm 4" lệch nhau giữa hai trang |
| 11 | 8,94 · 8,58 · 8,84, không ai tính trần | nhãn "tải lên cổ" đọc như con số cộng dồn theo năm; trang Giá, Liên hệ còn chung chung; thiếu ảnh thật |
| 12 | 6 · 6 · 6 vì dính trần (trước khi áp trần: 8,58 · 8,42 · 8,38) | cả ba: thẻ "Đọc tiếp" cuối bài mất tên bài trên điện thoại, lỗi do lần sửa sau vòng 11; nút cuối trang chủ bắt chọn form trước rồi mới nhắn được |
| 13 | 9,03 · 8,74 · 8,57, không ai tính trần | cả ba: chưa có ảnh thật, chưa ghi năm vào nghề và chứng chỉ (niềm tin 8,4 · 7,4 · 7,4); ảnh nhỏ ở danh sách blog bài nào cũng một người; nút Zalo mang nhiều tên; chấm "cổ" trong cảnh cuộn chỉ vào cằm |
| 14 | 9,08 · 8,81 · 8,58 (trung bình 8,82) | cả ba: đồng hồ "đã ngồi" ở đầu trang không ai hiểu đếm gì; ảnh động tác chồng mờ thành bốn chiếc giày; ảnh nhỏ trên blog gần như đen; không có ảnh và năng lực thật của Nghĩa |
| 15 (28/12, hai người) | 8,87 · 8,44 (trung bình 8,66) | hai mái tóc khác nhau giữa đầu trang và cảnh cuộn; ảnh động tác nền trắng lạc tông; trang chủ không cho xem khách nhận được gì; ảnh nhỏ blog tối; trang Về Nghĩa kết giống hệt trang chủ |
| 16 (28/12, hai người, sau khi sửa vòng 15) | 8,62 · 8,38 (trung bình 8,50) | cam kết và bảo hành đều ghi "thêm 1 tháng" nên dễ lẫn; "đóng lẻ từng tháng" khó hiểu; ba tờ mẫu trên điện thoại không báo còn tờ khác; nhãn "Minh họa" ở thẻ giá mất nền; vẫn thiếu ảnh thật và ngưỡng của cam kết |

Điểm tuyệt đối mỗi vòng do người mới chấm nên lên xuống khoảng 0,3 là bình thường. Vì vậy sau vòng 16 (đã sửa các lỗi của vòng này) có thêm một lượt **so mù bản cũ với bản mới**, một người chấm, tráo A/B:

| Trang | Bản cũ | Bản mới |
|---|---|---|
| Trang chủ, điện thoại | 7,2 | 7,9 |
| Trang chủ, máy tính | 7,4 | 8,0 |
| Bảng giá, máy tính | 7,6 | 7,8 |
| Về Nghĩa, điện thoại | 7,3 | 7,6 |
| Blog, điện thoại | 7,2 | 7,4 |

Bản mới thắng cả năm cặp. Lượt này bắt được số "~22 kg" chui dưới khung hình ở máy tính, đã sửa và đo lại ở chín cỡ màn hình; **chưa chấm lại sau lần sửa cuối**.

Trung bình từng tiêu chí ở vòng 2: ấn tượng 8,8 · màu 8,4 · chữ và bố cục 8,3 · điểm nhấn 9,0 · nội dung 8,3 · niềm tin 7,1 · hành động 8,2 · điện thoại 8,4 · kỹ thuật 9,3.

Sau vòng 2 đã sửa: ảnh động tác trong bài về tông xanh và có chữ thật; bìa bài viết đặt tiêu đề lên ảnh; thẻ giá có số buổi, tổng tiền, giá một buổi; form bỏ ô tên và số điện thoại vì khách tự gửi bằng Zalo của mình; kết quả đo thành bảng; ảnh nhỏ ở danh sách blog hết bị đen nửa khung.

Trung bình từng tiêu chí ở vòng 3: ấn tượng 8,6 · màu 8,6 · chữ và bố cục 8,5 · điểm nhấn 8,7 · nội dung 8,5 · niềm tin 7,3 · hành động 8,6 · điện thoại 8,5 · kỹ thuật 9,5.

Sau vòng 3 đã sửa: trên điện thoại câu "PT cho người ngồi 8 tiếng một ngày" lên trước đồng hồ; trang giá có hai tab Kèm 1-1 và Coaching online (điện thoại); trang liên hệ để nút Zalo trên cùng; mỗi tiêu đề chỉ một cụm chữ nghiêng; câu hỏi đầu của mục hỏi đáp mở sẵn; tia quét ở mục cuộn hết làm nhảy bố cục (CLS trang chủ 0,046 xuống 0,011). Thêm 15 việc nhỏ từ người đối chiếu code: tab Coaching online đưa giá lên trước, nút form ghi đúng việc nó làm ("Chép sẵn tin nhắn"), bảng so sánh dùng chi tiết riêng của Nghĩa, công cụ cơ thể nói "đốt mỗi ngày" trước rồi mới ghi TDEE, nút Instagram lên đầu trang Về Nghĩa.

Trung bình từng tiêu chí ở vòng 4: ấn tượng 8,7 · màu 8,7 · chữ và bố cục 8,4 · điểm nhấn 8,9 · nội dung 8,4 · niềm tin 7,4 · hành động 8,4 · điện thoại 7,9 · kỹ thuật 9,7. Điện thoại tụt vì thanh tab nổi ở trang giá đè lên chữ.

Sau vòng 4 đã sửa: thanh tab trang giá thành dải đặc, chỉ dính trong khu gói tập; form gửi lời nhắn còn một bước (bấm là chép tin và mở Zalo); nhãn lỗi ở mục cuộn mờ hẳn sau khi sửa xong; nút ở mục "đau mỏi" nói tên chỗ đau vừa chọn; bài blog trên điện thoại có mục lục gập; mọi nút giáo án chung một tên "Nhận giáo án miễn phí"; cuối mỗi mục hỏi đáp có chỗ hỏi thêm qua Zalo. Đầu trang chủ trên máy tính: thử đưa tiêu đề lên trên cùng, bốn người chấm mù đều chọn bố cục đang có, nên giữ và chỉ đặt chữ "tiếng", "phút" cạnh con số cho đọc liền.

Sau vòng 5 đã sửa: cảnh "Bây giờ" không còn nhãn tí hon, hết số thì hiện nút nhận giáo án; bỏ tia quét ở cảnh tập; ba thẻ giá trên điện thoại gọn lại để so được trong một màn, ghi rõ giá đóng từng tháng; "rep", "check form" ở chỗ bán hàng đổi thành "lần nâng", "sửa tư thế"; Về Nghĩa có nút nhắn Zalo trước mạng xã hội; trang công cụ canh trái; tóc nhân vật hết viền vàng (`tools/anh/toc-nau.py`); ảnh kho hạ màu. Có thử gom đồng hồ đầu trang về một bên: bốn người chấm mù, tổng điểm vẫn nghiêng về bản số nằm hai bên đầu, nên giữ.

Trung bình từng tiêu chí ở vòng 6: ấn tượng 8,8 · màu 8,7 · chữ và bố cục 8,6 · điểm nhấn 9,0 · nội dung 8,4 · niềm tin 7,6 · hành động 8,7 · điện thoại 8,6 · kỹ thuật 9,5.

Sau vòng 6 đã sửa: đồng hồ đầu trang trừ một tiếng nghỉ trưa; cảnh "Bây giờ" ẩn hẳn nhãn, cả khi nhảy thẳng tới; cảnh cuộn trên điện thoại có nút "Bỏ qua"; mỗi màn chỉ một nút đặc (nút trên thanh để viền mảnh khi còn thấy nút của trang, `scripts/nav.js`); trang PT Phú Nhuận có bản đồ khu vực 8km thật; hai thẻ giá online ngang hàng; bảng tự tính giá trên điện thoại đóng sẵn, mục "Gói nào cũng có" luôn hiện; ảnh và clip động tác phủ cùng một tông xanh đêm; công cụ cơ thể mở đầu kết quả bằng một câu nên làm gì trước; Về Nghĩa có mục "Mình nói trước mấy điều"; bài deadlift dời phần nghiên cứu xuống cuối; bảng so sánh trên điện thoại thành hai cột.

Vòng 7 tụt là do đợt sửa sau vòng 6: phủ lớp xanh lên ảnh động tác cho hợp tông làm da ngả tím, ảnh bìa bài trên điện thoại cắt mất đầu, dòng chữ cạnh đồng hồ dài quá chạm tóc. Từ nay ảnh có người thì chỉ hạ màu, không phủ màu, và xem ảnh chụp 390, 1280, 1440 trước khi đưa đi chấm.

Sau vòng 7 đã sửa: ba lỗi trên; thẻ bài viết khai sai chiều cao ảnh nên xén phẳng tóc; nhãn trên người ở cảnh cuộn không che tay, mặt; trang Kết quả có biểu đồ mẫu ghi rõ "Số liệu mẫu"; thẻ giá có nút Zalo riêng, máy tính giá mở sẵn đúng gói đang tô nổi, giá online ghi trọn gói; ảnh phòng tập đầu trang đủ sáng để nhận ra, điện thoại thì bỏ; form có lối gửi SMS trên điện thoại, máy tính dặn Ctrl+V; công cụ cơ thể trên điện thoại cất hình khi chọn mục tiêu, hiện lại khi kéo thời gian; đoạn chat trên điện thoại hiện hai tình huống trước.

Sau vòng 8 đã sửa: đầu trang gom đồng hồ thành một dòng lớn dưới tiêu đề, người đứng trọn bên phải; trang chủ điện thoại bớt mục phụ, ngắn đi một màn rưỡi; form hiện lại tin đã chép và chỉ cách dán; bảng giá ghi thêm giá đóng lẻ, mục cam kết thành mảng xanh; "Nhật ký cơ thể" còn hai ảnh lớn; công cụ cơ thể trên điện thoại giữ nửa người trên khi chọn mục tiêu, kèm BMI và mỡ cạnh hình.

Sau vòng 9 đã sửa: đồng hồ nhỏ bằng tiêu đề, đứng sau nút; trang chủ có mảng xanh ở "Những ngày khó" kèm nút nhắn, trang Về Nghĩa và PT Phú Nhuận cũng có một mảng; cảnh cuộn còn bốn nhãn, khung cuối ghi ba việc làm được; điện thoại bỏ bảng so sánh, còn 12 màn; form hiện sẵn tin sẽ gửi và có lối nhắn thẳng; mọi chỗ nói về buổi đầu đều ghi "buổi lẻ 600.000đ"; bỏ cặp hình trước và sau ở trang Về Nghĩa; "Tóm nhanh" lên đầu bài; bảng bốn cột trong bài xếp khối trên điện thoại; thử phím Tab đủ mười trang.

Sau vòng 10 đã sửa: thẻ có tiêu đề không in logo nữa; nhãn trang Công cụ đứng riêng một dòng; cảnh cuộn chỉ hiện đúng các năm có trong chuyện; nút chính màu trắng ở mọi trang, xanh chỉ là nền và trạng thái đang chọn; đồng hồ ghi rõ "nếu vào làm lúc 8:30"; bài nổi bật là chuyện dân văn phòng; lời mời cuối bài viết theo từng loại bài; trang PT Phú Nhuận thay phần chép từ bảng giá bằng cách chọn phòng tập; trang Công cụ có lối nhắn ở cuối; thẻ 1-1 có lối thử một buổi. Bài học: đổi cỡ tiêu đề bìa thì phải chụp thử tiêu đề dài nhất ở 360, 390 và 1440 trước khi chấm.

Sau vòng 12 đã sửa: tên bài trở lại ở thẻ "Đọc tiếp". Trang chủ điện thoại: người đứng ngay dưới nút, đồng hồ xuống dưới nối sang cảnh cuộn; số trong cảnh cuộn khớp đúng từng mốc. Nút Zalo cuối trang bấm là nhắn, phần soạn tin gập lại và chọn bằng thẻ thay ô xổ. Trang Về Nghĩa đặt "Mình từng" cạnh "Nên khi kèm bạn". Thêm lộ trình mẫu cho người đau lưng. Viền sáng quanh nhân vật đã sạch (`tools/anh/sach-vien.py`). Bài học: chụp đúng chỗ vừa sửa ở 360, 390, 1440 trước khi đưa lên, cả những thẻ dùng chung ở trang khác.

Trung bình từng tiêu chí ở vòng 13: ấn tượng 8,9 · màu 8,7 · chữ và bố cục 8,7 · điểm nhấn 9,2 · nội dung 8,7 · niềm tin 7,7 · hành động 9,0 · điện thoại 8,8 · kỹ thuật 9,7.

Sau vòng 13 đã sửa: cảnh cuộn có hàng mốc bấm được và chữ "Bỏ qua", chấm cổ đặt đúng gáy, chú thích gập lại một dòng; đồng hồ đầu trang ngoài giờ làm thì đếm ngược tới lần vào ghế kế tiếp; nút chỉ còn hai tên "Nhắn Zalo" và "Nhận giáo án"; bỏ bảng "Tự tập, Tập cùng mình"; hai giá ở trang chủ ngang hàng; bốn bước ở trang Về Nghĩa viết theo tuần của người đi làm; 0,5–1% và bảng mỡ cơ thể có nguồn bấm được; ảnh bìa bài trên điện thoại kín khung.

Trung bình từng tiêu chí ở vòng 14: ấn tượng 8,9 · màu 8,8 · chữ và bố cục 8,7 · điểm nhấn 9,0 · nội dung 8,7 · niềm tin 7,8 · hành động 9,1 · điện thoại 8,8 · kỹ thuật 9,8.

Sau vòng 14 đã sửa: bỏ đồng hồ đầu trang; clip động tác đổi khung dứt khoát, đau lưng dưới lấy bài mèo bò (ảnh sáng); ảnh nhỏ của blog sáng lên; "Bỏ qua" thành "Xem gói và giá"; nhãn mốc 13px; tổng tiền gói đứng đầu dòng dưới giá; lời mời giáo án giữa bài viết trên điện thoại; dải hình người dính còn khoảng 130px; nút chính trang liên hệ nằm trọn màn đầu; mấy tiêu đề chung chung đổi thành tên đúng việc. Chưa chấm lại.

Niềm tin là mục kéo điểm cả bảy vòng. Code không sửa được mục này, cần Nghĩa đưa thật: một ảnh ở phòng gym, năm bắt đầu làm PT, chứng chỉ (nếu có), tên phòng gym hay kèm, giá buổi đầu, mức số đo tính là "có tiến bộ" trong cam kết. Không có thì để trống, không viết đại.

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

**Chủ web chấm bản đó 5/10** (23/12/2026, 8 giờ sáng): "nhìn nó móp, nhìn nó cứ kỳ sao á". Các phần khác của trang đã ổn, chỉ con người phải làm lại.

Làm lại trong ngày: đổi sang nhân vật game của Quaternius (CC0), dáng gầy, béo, nhiều cơ học từ người thật (Meta MHR). Cách dựng ở `tools/3d/README.md`. Nguyên nhân tìm ra:
- **Móp:** ảnh vân nổi bị lộn chiều dọc nên bóng của khối cơ nằm sai bên. Kéo giãn từng vòng cho khớp số đo cũng làm người bị thắt khúc.
- **Mặt dị:** lưới chân mày kèm cả viền mi mắt, dời chân mày là viền mi chạy theo. Tai cao 9 cm, vểnh 2,3 cm (người thật cao hơn 6 cm).
- **Lưng loang nâu, nách có vết nhăn:** đèn không với tới nửa lưng, ảnh vân bị kéo giãn ở nách.

Chấm mù, thang 10. Mỗi ô là một người chấm lạ, xem cùng sáu người trên điện thoại, năm góc trên máy tính, không biết bản nào mới:

| Giờ | Bản | Bản mới | Bản chủ web cho 5 |
|---|---|---|---|
| 09:45 | 2f280d6ae | 6,5 · 6,5 · 7,0 | 4,0 · 4,5 · 4,5 |
| 10:17 | e3089b314 | 6,5 · 5,8 · 6,9 | 4,5 · 4,5 · 4,4 |
| 10:47 | dfa632a2e | 6,2 · 6,0 · 7,0 | 4,3 · 4,0 · 4,5 |
| 11:12 | e5625192c | 6,0 · 5,8 · 6,5 | 4,2 · 4,0 · 4,5 |
| 11:29 | 30fa8de14 | 6,0 · 6,0 · 7,0 | 4,0 · 4,0 · 4,5 |
| 12:00 | 00c7ef3ba | 6,0 · 6,0 · 7,0 | 4,5 · 4,5 · 4,5 |
| 12:23 | 479643921 | 6,0 · 6,0 · 6,8 | 4,2 · 4,5 · 4,2 |
| 12:45 | 50d2defd1 | 5,5 · 6,0 | 4,0 · 4,0 |
| 13:01 | b72613882 | 6,3 · 6,0 | 4,5 · 4,0 |
| 13:15 | 538d128ad | 6,5 · 6,5 | 4,3 · 4,5 |
| 13:38 | f9a6decbb | 5,5 · 6,5 | 4,0 · 4,0 |
| 13:46 | f562f06a2 | 6,5 · 6,0 | 4,5 · 4,5 |
| 14:00 | afd6ba3d7 | 6,0 · 6,3 | 4,0 · 4,3 |
| 14:12 | 496eff292 | 6,0 · 6,0 | 4,5 · 4,0 |
| 14:16 | 82d92f96c | 6,3 · 6,0 | 4,5 · 4,0 |
| 14:21 | ffdb5b555 | 6,3 · 6,5 | 4,5 · 5,0 |

Người thứ ba mỗi lượt so bản mới với bản ngay trước nó, chênh thường chỉ 0,5 nên chỉ dùng để bắt lỗi:
- Tóc bạc cắt sát như mũ bơi, vân da già lốm đốm: bỏ cả hai, dùng tóc vuốt thấp.
- Râu nhìn như dán lên mặt: bỏ.
- Mặt quay về người xem, tóc và da sạch hơn: 6,5 so với 6,0, là lần lên rõ nhất.
- Tăng gấp đôi độ rõ cơ tay chân: tụt còn 5,8 so với 6,2 vì dưới vai, ở gối, ống chân hiện gờ như vẽ lên da. Đã giảm lại, lấp chỗ thắt gấp dưới nách của dáng V, hạ khóe miệng nữ cho hết chu: 6,7 so với 6,5, mục "không móp" lên 7.
- Cả ba người đều chê ông 75 tuổi "chỉ là thanh niên đội tóc bạc": tóc trắng hơn, nếp nhăn rõ hơn, môi và da nhạt.

**Còn yếu:** ai cũng chung một khuôn mặt mỗi giới, dáng đứng và tay còn cứng, bàn tay thô, da một tông, ngực nữ nhìn ngang hơi tròn cục. Người chấm lạ cho khoảng 6 đến 6,5, chưa tới mức nhân vật game trả phí.

Chiều 23/12 chủ web quyết bỏ 3D trên web, chuyển sang **tranh phẳng sáu góc** (`tools/3d/ve/README.md`). Chấm mù như cũ, mỗi số là một người chấm lạ:

| Lần | Bản tranh | Điểm | Bản đang trên web | Người chấm chê gì nhất |
|---|---|---|---|---|
| 18 | V1 | 7,0 · 6,8 · 7,4 | 4,0 · 4,2 | |
| 19 | V2 | 7,0 · 6,2 · 6,5 | | |
| 20 | V3 | 7,0 · 6,2 · 6,5 | 3,5 | |
| 21 | V4 | 7,3 · 6,7 · 6,5 · 6,5 | 3,5 | chủ web xem: "vẫn thấy hơi méo", vì người đứng xoay nhẹ, dồn chân, nghiêng vai |
| 22 | V5: đứng thẳng, cân hai bên, vẽ lại cả bộ | 6,4 · 6,5 · 7,0 · 7,0 | 4,0 | vai xuôi như khoác áo choàng, lưng người đô phẳng, da ngả cam |
| 23 | V6: vai ngang, đầu to lại, lưng nam vẽ lại, da một màu | 6,2 · 6,3 · 7,0 · 7,0 | 4,0 | dáng cứng như ma-nơ-canh, múi bụng đều như đúc, mặt người béo chưa béo theo thân |
| 24 | V8: vẽ lại cả bộ, quần thể thao rộng, giày, tay thả lỏng | 6,3 · 5,5 · 5,8 · 6,5 | 5,3 · 6,0 · 6,2 (V6), 2 trên 3 người chọn V6: **không đưa lên** | canh tranh ép sát lưới làm vai gãy góc, hàm nam béo phình, ông già hằn sườn |
| 25 | V9: tranh như V8, chỉ khớp chặt ở chỗ quấn thước dây, tỉa sườn và hàm | 6,8 · 6,7 · 6,4 · 7,0 | 5,4 · 5,9 · 5,8 (V6), cả 3 người chọn V9: **đưa lên** | bắp chân phình rồi thắt ở cổ chân, khuỷu ông già có vạch ngang, một kiểu đứng |
| 26 | V10: cổ chân, bắp chân theo tỉ lệ người thật, gấu quần gọn, khuỷu tay ông bà già mịn, sáng tối có khối hơn, chấm đo ngực dời ra bên sườn | 6,5 · 7,3 · 6,7 · 7,0 | 6,4 · 7,3 · 6,5 (V9), 2 trên 3 người chọn V10, đều nói hai bản gần giống nhau: **đưa lên** | người trẻ người già một khuôn mặt, ngón tay cong, múi bụng đều như đúc |
| 27 | V11: da mịn kiểu nhân vật 3D, bớt lấm tấm; ở nhánh `v11-nguoi-sua` (chỉ có trên máy Nghĩa, chưa đẩy lên) | lượt 1: 7,2; sửa tai, má đỏ, vệt đen ở nách rồi lượt 2: 7,2 | 7,4 và 7,25 (V10); trong 12 cặp V10 thắng 8 rồi 6, V11 thắng 2 rồi 4, còn lại hoà: **không đưa lên** | da như nhựa, mặt người già trẻ quá; cả hai bản: người đô con đầu nhỏ, cổ chúi khi nhìn ngang, ngón tay cong |
| 28 | V12: sửa khung dáng (đầu to hơn, cổ thẳng, cẳng tay thon, ngón tay gần thẳng) rồi vẽ lại; mới thử MỘT dáng nam đô con, 4 góc; ở nhánh `khung-moi` (chỉ có trên máy Nghĩa) | 7,7 (mặt 7,6; thân 7,4; da 8,0) | 7,1; V12 thắng cả 4 góc, nhưng **chưa đưa lên** vì mới có một dáng và chưa tới 9. Lượt này bản cũ đều nằm bên A | vai, bắp tay còn phồng, ngực nhô khi nhìn ngang, cẳng chân nhỏ, ngón tay cong ở góc sau |
| 29 | V13: sửa khung dáng thêm một lần (vai, tay, ngực, cổ), Codex vẽ lại cả 20 dáng, bốn góc mỗi dáng (80 tranh). Một người chấm mù tám dáng, bốn góc | 7,9 (dáng 7,8; mặt 7,8; liền khối 8; đúng dáng 8,1) | 7,4 (V10); V13 thắng cả 8 dáng: **đưa lên** | chưa ai cho 9: bà lớn tuổi mặt còn trẻ, vai nhìn ngang có đường hằn. Cẳng chân lùi sau đùi khi nhìn ngang đã nắn lại sau lượt chấm, **chưa chấm lại** |
| 30 | Vẽ lại hai dáng bà lớn tuổi (`nu-gia`, `nu-giabeo`), bốn góc: tóc bạc búi, mặt đúng tuổi | tự xem, chưa đem chấm riêng | | |

Từ lần 24 chấm mù cùng lúc với bản đang trên web, thua thì không đưa lên.

Lần sau chấm nhân vật: xem cả mặt bên, sau lưng, lúc xoay và lúc kéo cân nặng.

### Còn thiếu để lên 9 trở lên (chỉ chủ web bổ sung được)
- Ảnh chụp thật của Nghĩa, chứng chỉ, làm PT từ khi nào, tên phòng gym hay tập.
- Số đo trước/sau thật của Nghĩa hoặc một học viên đồng ý đăng.
- Buổi đầu miễn phí hay tính tiền.
- Ngưỡng của cam kết 3 tháng (tập tối thiểu bao nhiêu buổi, thay đổi bao nhiêu thì tính là đạt), hoàn tiền, bảo lưu.
- Địa chỉ Google Sheet (`sheetEndpoint`) để form gửi thẳng, khách khỏi phải dán.
