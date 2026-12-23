# Thiết kế: gu đã chốt

Chủ web đã xem và chọn. Đừng thử lại những thứ ở cột "Đã bị chê".

| Mục | Đang dùng | Đã bị chê |
|---|---|---|
| Màu (`src/styles/tokens.css`), chủ web chọn theo một ảnh mẫu | nền đêm xanh mực `--bg #060A1E` có sao li ti; thẻ chàm `--surface #11174A`; xanh điện `--accent #2F6BF6` cho nút; xanh sáng `--hl #5B8CFF` cho chữ nghiêng, nét; `--block #1A2A8A` cho mảng lớn (chỉ đầu trang chủ và khối cuối trang) | nền than, xanh phủ cả trang, lime, cam, teal, nền sáng |
| Chữ (`src/styles/fonts.css`) | Inter cho mọi thứ, tiêu đề nét 800 viết thường; đúng một, hai chữ trong tiêu đề gắn `.hl` thành Noto Serif Display nghiêng màu `--hl` | Archivo bè ngang, chữ in hoa to, Be Vietnam Pro |
| Điểm nhấn | badge nhỏ nằm cạnh nội dung (ví dụ "Thay đổi rõ nhất") | nhãn to, rực, dán đè lên hình |
| Chuyển động | tối đa một chuyển động tự chạy mỗi trang (trang chủ: đồng hồ "đã ngồi" đếm lên một lần); còn lại chạy khi người xem bấm hoặc cuộn | viền sáng, thẻ nghiêng, chữ chạy, banner tự trượt |
| Lượng chữ | mỗi mục một ý, câu ngắn | đoạn dài, chú thích thừa ở chân trang |
| Nhân vật 3D | nhân vật game của Quaternius (mặt, tóc, ảnh da vẽ tay) gắn lên dáng người thật; đứng thẳng, hai bên cân nhau, đồ thể thao ôm sát màu xám than, cạp xanh; cơ là khối phồng thật, không vẽ gân; đèn chính ấm từ bên trái, viền sáng xanh rất nhẹ; có nét tuổi tác | bản lộ thớ cơ (gân guốc, ghê), bản xám trơn, bản đầu hoạt hình mặc quần rộng (3/10: "dị", "như tờ giấy", "lỏng lẻo"), bản người mẫu Blender kéo giãn từng vòng (5/10: "móp", "kỳ kỳ") |
| Điện thoại | menu mở toàn màn hình (`Header.astro`, `scripts/nav.js`) | thanh liên hệ dính đáy |

Logo có một nguồn duy nhất: `src/data/logo.mjs` (menu, chân trang, khung ảnh, ảnh bìa; `favicon.svg` tự sinh lại mỗi lần build).

Chấm lại giao diện: tiêu chí, trần điểm và kết quả các lần trước ở [cham-diem/web.md](cham-diem/web.md).
