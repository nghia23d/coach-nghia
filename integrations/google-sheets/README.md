# Nối web với Google Sheet (miễn phí)

1. Tạo Google Sheet mới, đặt tên "Coach Nghĩa - Khách hàng".
2. Menu **Tiện ích mở rộng → Apps Script**, xóa code mẫu, dán toàn bộ `Code.gs`. Muốn nhận email khi có khách: điền `NOTIFY_EMAIL`.
3. **Triển khai → Tùy chọn triển khai mới → Ứng dụng web**: Thực thi với "Tôi", Ai có quyền truy cập "Bất kỳ ai". Cấp quyền.
4. Copy URL kết thúc bằng `/exec`, dán vào `sheetEndpoint` trong `src/config.mjs`, rồi `npm run deploy`.

Sau đó:
- Form ở /lien-he/ ghi vào tab đầu (cột "Trạng thái" để chăm sóc khách: Mới → Đã gọi → Đang tập...).
- Mỗi lần ai đó tạo giáo án, tab "Giáo án" ghi 1 dòng (không có tên, SĐT).
- `<URL>?report=1` trả số liệu tổng hợp, dùng cho trang quản trị sau này.
