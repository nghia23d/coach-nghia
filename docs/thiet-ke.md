# Thiết kế: gu đã chốt

Chủ web đã xem và chọn. Đừng thử lại những thứ ở cột "Đã bị chê".

| Mục | Đang dùng | Đã bị chê |
|---|---|---|
| Màu (`src/styles/tokens.css`) | nền than `#12151B`; xanh trầm `--accent #4468CC` cho nút; `--block #273F80` cho mảng lớn (chỉ đầu trang chủ và khối cuối trang); đào `--warm #FFB86B` cho đúng một thứ đáng chú ý nhất mỗi trang | xanh tươi `#2458F2` (chói), lime, cam, teal, nền sáng |
| Chữ | một font Be Vietnam Pro, tiêu đề nét 700, viết thường | Archivo bè ngang, chữ in hoa to |
| Điểm nhấn | badge nhỏ nằm cạnh nội dung (ví dụ "Thay đổi rõ nhất") | nhãn to, rực, dán đè lên hình |
| Chuyển động | tối đa một chuyển động tự chạy mỗi trang (trang chủ: đồng hồ "đã ngồi" đếm lên một lần); còn lại chạy khi người xem bấm hoặc cuộn | viền sáng, thẻ nghiêng, chữ chạy, banner tự trượt |
| Lượng chữ | mỗi mục một ý, câu ngắn | đoạn dài, chú thích thừa ở chân trang |
| Điện thoại | menu mở toàn màn hình (`Header.astro`, `scripts/nav.js`) | thanh liên hệ dính đáy |

Logo có một nguồn duy nhất: `src/data/logo.mjs` (menu, chân trang, khung ảnh, ảnh bìa; `favicon.svg` tự sinh lại mỗi lần build).

Chấm lại giao diện: tiêu chí, trần điểm và kết quả các lần trước ở [cham-diem/web.md](cham-diem/web.md).
