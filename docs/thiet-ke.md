# Thiết kế: gu đã chốt

Chủ web đã xem và chọn. Đừng thử lại những thứ ở cột "Đã bị chê".

| Mục | Đang dùng | Đã bị chê |
|---|---|---|
| Màu (`src/styles/tokens.css`), chủ web chọn theo một ảnh mẫu | nền đêm xanh mực `--bg #060A1E` có sao li ti; thẻ chàm `--surface #0F1542`; xanh điện `--accent #2F64DF` cho nút; xanh sáng `--hl #618EF5` cho chữ nghiêng, nét; `--block #172678` cho mảng lớn (chỉ đầu trang chủ và khối cuối trang) | nền than, xanh phủ cả trang, lime, cam, teal, nền sáng; bộ xanh cũ rực hơn 10% (`#2F6BF6`, `#1A2A8A`): "chói", hạ ngày 24/12/2026 |
| Chữ (`src/styles/fonts.css`) | Inter cho mọi thứ, tiêu đề nét 800 viết thường; đúng một, hai chữ trong tiêu đề gắn `.hl` thành Noto Serif Display nghiêng màu `--hl` | Archivo bè ngang, chữ in hoa to, Be Vietnam Pro |
| Điểm nhấn | badge nhỏ nằm cạnh nội dung (ví dụ "Thay đổi rõ nhất") | nhãn to, rực, dán đè lên hình |
| Chuyển động | tối đa một chuyển động tự chạy mỗi trang (trang chủ: cảnh cuộn "10 năm"); còn lại chạy khi người xem bấm hoặc cuộn | viền sáng, thẻ nghiêng, chữ chạy, banner tự trượt, đồng hồ đếm "đã ngồi" ở đầu trang (27/12: cả ba người chấm không hiểu nó đếm gì) |
| Lượng chữ | mỗi mục một ý, câu ngắn | đoạn dài, chú thích thừa ở chân trang |
| Nhân vật công cụ cơ thể | tranh như nhân vật chính của phim hoạt hình 3D, đứng thẳng cân hai bên, sáu góc, sáng đều rồi tô đèn: đèn chính ấm bên trái, viền xanh bên phải, bục tròn phát sáng; nam quần thể thao rộng có dây rút, nữ áo thể thao và quần ngắn, đều xanh đêm cạp xanh, giày trắng, kín đáo; cơ rõ mà mềm, không gân; mặt hiền, có tóc, có nét tuổi tác | lưới 3D chạy trên web dưới mọi kiểu: lộ thớ cơ (gân guốc), xám trơn, đầu ghép mặc đồ rộng (3/10: "dị", "như tờ giấy"), kéo giãn từng vòng (5/10: "móp"), chiếu tranh lên lưới (xoay thì nhòe). Nhịp thở, bóp hình lúc xoay, thế đứng dồn chân nghiêng vai (nhìn thành méo) |
| Điện thoại | menu mở toàn màn hình (`Header.astro`, `scripts/nav.js`) | thanh liên hệ dính đáy |

Logo có một nguồn duy nhất: `src/data/logo.mjs` (menu, chân trang, khung ảnh, ảnh bìa; `favicon.svg` tự sinh lại mỗi lần build).

Chấm lại giao diện: tiêu chí, trần điểm và kết quả các lần trước ở [cham-diem/web.md](cham-diem/web.md).
